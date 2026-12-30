import "server-only";

import {randomUUID} from "node:crypto";
import sharp, {type Metadata, type Sharp} from "sharp";
import {
    allowsSvgForCategory,
    MEDIA_CATEGORY_FOLDERS,
    MAX_MEDIA_FILE_BYTES,
    MAX_RASTER_UPLOAD_BYTES,
    SVG_MIME_TYPE,
    type MediaCategory,
} from "@/lib/media/categories";
import {extractPhotoMetadata} from "@/lib/media/exif";
import type {ExtractedPhotoMetadata} from "@/lib/media/types";
import {
    PORTFOLIO_MEDIA_BUCKET,
    UPLOAD_STAGING_BUCKET,
} from "@/lib/supabase/config";
import type {TypedSupabaseClient} from "@/lib/supabase/server";

type SupportedSharpFormat = "jpeg" | "png" | "webp" | "avif";

const FORMAT_META: Record<
    SupportedSharpFormat,
    { mime: string; ext: string }
> = {
    jpeg: {mime: "image/jpeg", ext: "jpg"},
    png: {mime: "image/png", ext: "png"},
    webp: {mime: "image/webp", ext: "webp"},
    avif: {mime: "image/avif", ext: "avif"},
};

const MAX_IMAGE_DIMENSION = 3000;

const MANAGED_FOLDER_PREFIXES = Object.values(MEDIA_CATEGORY_FOLDERS).map(
    (folder) => `${folder}/`,
);

const STAGED_UPLOAD_PATH_PATTERN =
    /^(\d{13})-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)$/i;

const STALE_STAGED_UPLOAD_AGE_MS = 60 * 60 * 1000; // 1 hour

const DISALLOWED_SVG_TAGS = new Set([
    "script",
    "foreignobject",
    "iframe",
    "object",
    "embed",
    "applet",
]);

const SAFE_DATA_IMAGE_URI_PREFIXES = [
    "data:image/png",
    "data:image/jpeg",
    "data:image/jpg",
    "data:image/webp",
    "data:image/avif",
    "data:image/gif",
];

/**
 * Inspects binary magic headers rather than trusting client-supplied MIME types
 * or filename extensions.
 */
function hasValidImageSignature(buffer: Buffer): boolean {
    if (buffer.length < 12) return false;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return true;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return true;
    }

    // WebP: RIFF....WEBP
    if (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return true;
    }

    // AVIF / ISOBMFF: ....ftypavif or ....ftypavis
    if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
        const brand = buffer.subarray(8, 12).toString("ascii");
        if (brand === "avif" || brand === "avis" || brand === "mif1") {
            return true;
        }
    }

    return false;
}

/**
 * Byte-level inspection to determine whether an uploaded buffer is UTF-8 XML
 * representing an SVG document.
 */
function looksLikeSvgBuffer(buffer: Buffer): boolean {
    if (buffer.length === 0 || buffer.includes(0x00)) return false;

    const text = buffer
        .toString("utf8")
        .replace(/^\uFEFF/, "")
        .trim();

    if (!text.startsWith("<")) return false;
    return /<svg(?:\s|>)/i.test(text) && /<\/svg\s*>/i.test(text);
}

function decodeXmlEntities(value: string): string {
    return value
        .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
            const code = Number.parseInt(hex, 16);
            return Number.isFinite(code) ? String.fromCodePoint(code) : "";
        })
        .replace(/&#([0-9]+);?/g, (_, dec: string) => {
            const code = Number.parseInt(dec, 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : "";
        })
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'");
}

function isUnsafeSvgUri(rawValue: string): boolean {
    const normalized = decodeXmlEntities(rawValue)
        .replace(/[\u0000-\u0020]+/g, "")
        .toLowerCase();

    if (!normalized) return false;
    if (normalized.startsWith("#")) return false;
    if (
        normalized.startsWith("javascript:") ||
        normalized.startsWith("vbscript:")
    ) {
        return true;
    }
    if (normalized.startsWith("data:")) {
        return !SAFE_DATA_IMAGE_URI_PREFIXES.some((prefix) =>
            normalized.startsWith(prefix),
        );
    }
    if (/^(?:https?:|\/\/)/i.test(normalized)) {
        return true;
    }
    return false;
}

function validateSvgMarkupSecurity(svg: string): void {
    if (/<!\s*ENTITY\b/i.test(svg) || /<!\s*DOCTYPE\b[^>]*\[/i.test(svg)) {
        throw new Error("SVG contains unsupported XML entity declarations.");
    }

    if (/<\s*(script|foreignobject|iframe|object|embed|applet)\b/i.test(svg)) {
        throw new Error("SVG files containing scripts or embedded active content are not allowed.");
    }

    // Inspect <style> blocks for external imports or script expressions.
    const styleBlockPattern = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let styleMatch: RegExpExecArray | null;
    while ((styleMatch = styleBlockPattern.exec(svg)) !== null) {
        const css = decodeXmlEntities(styleMatch[1] ?? "");
        const compactCss = css.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
        if (
            compactCss.includes("@import") ||
            compactCss.includes("javascript:") ||
            compactCss.includes("vbscript:") ||
            compactCss.includes("expression(") ||
            /url\s*\(\s*["']?\s*(?:https?:|\/\/|javascript:|vbscript:|data:text\/html|data:image\/svg)/i.test(
                css,
            )
        ) {
            throw new Error("SVG stylesheet contains disallowed directives or external URLs.");
        }
    }

    // Inspect every opening tag and its attributes.
    const tagPattern =
        /<([a-zA-Z][\w:-]*)((?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?)\s*\/?>/g;
    const attrPattern =
        /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

    let tagMatch: RegExpExecArray | null;
    while ((tagMatch = tagPattern.exec(svg)) !== null) {
        const tagName = (tagMatch[1] ?? "").toLowerCase();
        const localTagName = tagName.includes(":")
            ? tagName.split(":").pop() ?? tagName
            : tagName;
        const rawAttrs = tagMatch[2] ?? "";

        if (DISALLOWED_SVG_TAGS.has(localTagName)) {
            throw new Error(
                "SVG files containing scripts or embedded active content are not allowed.",
            );
        }

        attrPattern.lastIndex = 0;
        let attrMatch: RegExpExecArray | null;
        while ((attrMatch = attrPattern.exec(rawAttrs)) !== null) {
            const attrName = (attrMatch[1] ?? "").toLowerCase();
            const attrValue = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";

            if (/^on[a-z]+$/.test(attrName)) {
                throw new Error(
                    "SVG files containing inline event handlers are not allowed.",
                );
            }

            if (
                attrName === "href" ||
                attrName === "xlink:href" ||
                attrName === "src"
            ) {
                if (isUnsafeSvgUri(attrValue)) {
                    throw new Error(
                        "SVG files containing unsafe or external resource links are not allowed.",
                    );
                }
            }

            if (attrName === "style") {
                const decodedStyle = decodeXmlEntities(attrValue);
                const compactStyle = decodedStyle
                    .replace(/[\u0000-\u0020]+/g, "")
                    .toLowerCase();
                if (
                    compactStyle.includes("javascript:") ||
                    compactStyle.includes("vbscript:") ||
                    compactStyle.includes("expression(") ||
                    /url\s*\(\s*["']?\s*(?:https?:|\/\/|javascript:|vbscript:|data:text\/html|data:image\/svg)/i.test(
                        decodedStyle,
                    )
                ) {
                    throw new Error(
                        "SVG inline styles contain disallowed expressions or external URLs.",
                    );
                }
            }

            if (
                (localTagName === "animate" || localTagName === "set") &&
                attrName === "attributename"
            ) {
                const targetAttr = attrValue.trim().toLowerCase();
                if (
                    /^on[a-z]+$/.test(targetAttr) ||
                    targetAttr === "href" ||
                    targetAttr === "xlink:href"
                ) {
                    throw new Error(
                        "SVG animations targeting event handlers or links are not allowed.",
                    );
                }
            }
        }
    }
}

/**
 * Validates, sanitizes, and losslessly optimizes an SVG buffer while verifying
 * XML structure and intrinsic dimensions via Sharp (librsvg).
 */
async function processSvgBuffer(inputBuffer: Buffer): Promise<{
    outputBuffer: Buffer;
    width: number;
    height: number;
}> {
    if (inputBuffer.includes(0x00)) {
        throw new Error("Invalid SVG file.");
    }

    let svg = inputBuffer
        .toString("utf8")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n?/g, "\n");

    validateSvgMarkupSecurity(svg);

    // Losslessly strip non-visual XML preamble, comments, DOCTYPE, and editor metadata.
    svg = svg
        .replace(/<\?xml[\s\S]*?\?>/gi, "")
        .replace(/<!DOCTYPE\b[^>]*>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<metadata\b[^>]*>[\s\S]*?<\/metadata>/gi, "")
        .trim();

    if (!/^<svg(?:\s|>)/i.test(svg) || !/<\/svg\s*>$/i.test(svg)) {
        throw new Error(
            "Invalid SVG document. The file must contain a single root <svg> element.",
        );
    }

    // Standalone SVGs rendered inside <img> require the SVG XML namespace.
    const openingTagMatch = svg.match(/^<svg\b[^>]*>/i);
    if (openingTagMatch && !/\bxmlns\s*=/i.test(openingTagMatch[0])) {
        svg = svg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    // Lossless whitespace cleanup (preserve inter-tag spacing when <text> is present).
    if (!/<text\b/i.test(svg)) {
        svg = svg.replace(/>\s+</g, "><");
    } else {
        svg = svg.replace(/\n[ \t]*\n+/g, "\n");
    }
    svg = svg.trim();

    const outputBuffer = Buffer.from(svg, "utf8");

    // Verify well-formed XML & extract intrinsic dimensions using Sharp/librsvg.
    let metadata: Metadata;
    try {
        metadata = await sharp(outputBuffer, {failOn: "error"}).metadata();
    } catch {
        throw new Error("Corrupted or malformed SVG file. Please upload a valid SVG.");
    }

    if (metadata.format !== "svg") {
        throw new Error("Uploaded file is not a valid SVG image.");
    }

    const width = metadata.width && metadata.width > 0 ? metadata.width : 512;
    const height = metadata.height && metadata.height > 0 ? metadata.height : 512;

    return {outputBuffer, width, height};
}

export interface UploadedMediaResult {
    url: string;
    path: string;
    width: number;
    height: number;
    mimeType: string;
    originalSize: number;
    compressedSize: number;
    exif?: ExtractedPhotoMetadata;
}

/**
 * Validates binary image bytes (or SVG XML for logo categories), applies
 * lossless compression/optimization preserving visual quality, and uploads to
 * Supabase Storage.
 */
export async function processAndUploadMedia(
    supabase: TypedSupabaseClient,
    inputBuffer: Buffer,
    category: MediaCategory,
): Promise<UploadedMediaResult> {
    if (inputBuffer.length === 0) {
        throw new Error("Uploaded file is empty.");
    }

    if (inputBuffer.length > MAX_RASTER_UPLOAD_BYTES) {
        throw new Error("File exceeds the 20 MB upload size limit.");
    }

    const folder = MEDIA_CATEGORY_FOLDERS[category];

    // Handle SVG uploads exclusively for company, education, and organization logos.
    if (!hasValidImageSignature(inputBuffer)) {
        if (looksLikeSvgBuffer(inputBuffer)) {
            if (!allowsSvgForCategory(category)) {
                throw new Error(
                    "SVG files are only supported for company, institution, and organization logos.",
                );
            }

            if (inputBuffer.length > MAX_MEDIA_FILE_BYTES) {
                throw new Error("SVG file exceeds the 10 MB size limit.");
            }

            const {outputBuffer, width, height} =
                await processSvgBuffer(inputBuffer);
            const storagePath = `${folder}/${Date.now()}-${randomUUID()}.svg`;

            const {error: uploadError} = await supabase.storage
                .from(PORTFOLIO_MEDIA_BUCKET)
                .upload(storagePath, outputBuffer, {
                    contentType: SVG_MIME_TYPE,
                    cacheControl: "31536000",
                    upsert: false,
                });

            if (uploadError) {
                throw new Error(`Storage upload failed: ${uploadError.message}`);
            }

            const {
                data: {publicUrl},
            } = supabase.storage
                .from(PORTFOLIO_MEDIA_BUCKET)
                .getPublicUrl(storagePath);

            return {
                url: publicUrl,
                path: storagePath,
                width,
                height,
                mimeType: SVG_MIME_TYPE,
                originalSize: inputBuffer.length,
                compressedSize: outputBuffer.length,
            };
        }

        throw new Error(
            allowsSvgForCategory(category)
                ? "Unsupported or corrupted image file. Only PNG, JPG, WebP, AVIF, and SVG images are allowed."
                : "Unsupported or corrupted image file. Only PNG, JPG, WebP, and AVIF images are allowed.",
        );
    }

    const metadata = await sharp(inputBuffer, {failOn: "error"}).metadata();
    const format = metadata.format as SupportedSharpFormat | undefined;

    if (!format || !(format in FORMAT_META)) {
        throw new Error(
            allowsSvgForCategory(category)
                ? "Unsupported image format. Please upload a PNG, JPG, WebP, AVIF, or SVG image."
                : "Unsupported image format. Please upload a PNG, JPG, WebP, or AVIF image.",
        );
    }

    const [{outputBuffer, outputFormat, width, height}, exif] =
        await Promise.all([
            convertRasterToWebpOrKeepOriginal(
                inputBuffer,
                format,
                metadata,
                category,
            ),
            category === "photography"
                ? extractPhotoMetadata(inputBuffer, metadata)
                : Promise.resolve(undefined),
        ]);

    const {mime, ext} = FORMAT_META[outputFormat];
    const storagePath = `${folder}/${Date.now()}-${randomUUID()}.${ext}`;

    const {error: uploadError} = await supabase.storage
        .from(PORTFOLIO_MEDIA_BUCKET)
        .upload(storagePath, outputBuffer, {
            contentType: mime,
            cacheControl: "31536000",
            upsert: false,
        });

    if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const {
        data: {publicUrl},
    } = supabase.storage.from(PORTFOLIO_MEDIA_BUCKET).getPublicUrl(storagePath);

    return {
        url: publicUrl,
        path: storagePath,
        width,
        height,
        mimeType: mime,
        originalSize: inputBuffer.length,
        compressedSize: outputBuffer.length,
        ...(exif ? {exif} : {}),
    };
}

function getDisplayDimensions(metadata: Metadata): {
    width: number;
    height: number;
} {
    const rawWidth = metadata.width ?? 1200;
    const rawHeight = metadata.height ?? 900;
    const isTransposed =
        metadata.orientation !== undefined &&
        metadata.orientation >= 5 &&
        metadata.orientation <= 8;
    return isTransposed
        ? {width: rawHeight, height: rawWidth}
        : {width: rawWidth, height: rawHeight};
}

/**
 * Encodes an already-resized Sharp pipeline back into its original format so
 * resized uploads never exceed MAX_IMAGE_DIMENSION even when WebP is not smaller.
 */
async function encodeResizedOriginalFormat(
    pipeline: Sharp,
    format: SupportedSharpFormat,
    isPhotography: boolean,
): Promise<{
    outputBuffer: Buffer;
    outputFormat: SupportedSharpFormat;
    width: number;
    height: number;
}> {
    if (format === "png") {
        const res = await pipeline
            .clone()
            .png({compressionLevel: 6, adaptiveFiltering: true})
            .toBuffer({resolveWithObject: true});
        return {
            outputBuffer: res.data,
            outputFormat: "png",
            width: res.info.width,
            height: res.info.height,
        };
    }

    if (format === "jpeg") {
        const res = await pipeline
            .clone()
            .jpeg({
                quality: isPhotography ? 92 : 90,
                progressive: true,
            })
            .toBuffer({resolveWithObject: true});
        return {
            outputBuffer: res.data,
            outputFormat: "jpeg",
            width: res.info.width,
            height: res.info.height,
        };
    }

    if (format === "avif") {
        const res = await pipeline
            .clone()
            .avif({quality: isPhotography ? 85 : 75, effort: 4})
            .toBuffer({resolveWithObject: true});
        return {
            outputBuffer: res.data,
            outputFormat: "avif",
            width: res.info.width,
            height: res.info.height,
        };
    }

    const res = await pipeline
        .clone()
        .webp({
            quality: isPhotography ? 92 : 90,
            alphaQuality: 100,
            effort: 4,
            smartSubsample: true,
            ...(isPhotography ? {preset: "photo" as const} : {}),
        })
        .toBuffer({resolveWithObject: true});
    return {
        outputBuffer: res.data,
        outputFormat: "webp",
        width: res.info.width,
        height: res.info.height,
    };
}

/**
 * Normalizes EXIF orientation, preserves ICC color profiles, resizes images
 * exceeding 3000px on either side while preserving aspect ratio, and converts
 * to WebP. Uses lossless WebP for lossless inputs (PNG/WebP) and high-quality
 * perceptual WebP for already-lossy inputs (JPEG/AVIF) to avoid bloated,
 * CPU-heavy lossless re-encoding of photographic JPEGs.
 */
async function convertRasterToWebpOrKeepOriginal(
    inputBuffer: Buffer,
    format: SupportedSharpFormat,
    metadata: Metadata,
    category: MediaCategory,
): Promise<{
    outputBuffer: Buffer;
    outputFormat: SupportedSharpFormat;
    width: number;
    height: number;
}> {
    const isPhotography = category === "photography";
    const displayDims = getDisplayDimensions(metadata);
    const needsResize =
        displayDims.width > MAX_IMAGE_DIMENSION ||
        displayDims.height > MAX_IMAGE_DIMENSION;

    const pipeline = sharp(inputBuffer, {failOn: "error"})
        .rotate()
        .keepIccProfile();

    if (needsResize) {
        pipeline.resize({
            width: MAX_IMAGE_DIMENSION,
            height: MAX_IMAGE_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
        });
    }

    const keepOriginal = () => ({
        outputBuffer: inputBuffer,
        outputFormat: format,
        ...displayDims,
    });

    // PNG and existing WebP: try lossless WebP first.
    if (format === "png" || format === "webp") {
        const lossless = await pipeline
            .clone()
            .webp({lossless: true, effort: 4})
            .toBuffer({resolveWithObject: true});

        if (
            lossless.data.length < inputBuffer.length &&
            lossless.data.length <= MAX_MEDIA_FILE_BYTES
        ) {
            return {
                outputBuffer: lossless.data,
                outputFormat: "webp",
                width: lossless.info.width,
                height: lossless.info.height,
            };
        }

        if (!needsResize && inputBuffer.length <= MAX_MEDIA_FILE_BYTES) {
            return keepOriginal();
        }

        if (needsResize) {
            const resizedFallback = await encodeResizedOriginalFormat(
                pipeline,
                format,
                isPhotography,
            );

            if (
                lossless.data.length < resizedFallback.outputBuffer.length &&
                lossless.data.length <= MAX_MEDIA_FILE_BYTES
            ) {
                return {
                    outputBuffer: lossless.data,
                    outputFormat: "webp",
                    width: lossless.info.width,
                    height: lossless.info.height,
                };
            }

            if (resizedFallback.outputBuffer.length <= MAX_MEDIA_FILE_BYTES) {
                return resizedFallback;
            }
        }

        const highQualityWebp = await encodeResizedOriginalFormat(
            pipeline,
            "webp",
            isPhotography,
        );
        if (highQualityWebp.outputBuffer.length <= MAX_MEDIA_FILE_BYTES) {
            return highQualityWebp;
        }

        throw new Error("Processed image exceeds the 10 MB storage size limit.");
    }

    // Already-lossy inputs (JPEG / AVIF): skip lossless WebP (which expands
    // photographic pixels 3x-5x and burns serverless CPU time) and encode
    // directly to high-quality WebP in a single pass.
    const encoded = await pipeline
        .clone()
        .webp({
            quality: isPhotography ? 92 : 90,
            alphaQuality: 100,
            effort: 4,
            smartSubsample: true,
            ...(isPhotography ? {preset: "photo" as const} : {}),
        })
        .toBuffer({resolveWithObject: true});

    if (
        encoded.data.length < inputBuffer.length &&
        encoded.data.length <= MAX_MEDIA_FILE_BYTES
    ) {
        return {
            outputBuffer: encoded.data,
            outputFormat: "webp",
            width: encoded.info.width,
            height: encoded.info.height,
        };
    }

    if (!needsResize && inputBuffer.length <= MAX_MEDIA_FILE_BYTES) {
        return keepOriginal();
    }

    if (!needsResize && encoded.data.length <= MAX_MEDIA_FILE_BYTES) {
        return {
            outputBuffer: encoded.data,
            outputFormat: "webp",
            width: encoded.info.width,
            height: encoded.info.height,
        };
    }

    const resizedFallback = await encodeResizedOriginalFormat(
        pipeline,
        format,
        isPhotography,
    );
    if (
        encoded.data.length < resizedFallback.outputBuffer.length &&
        encoded.data.length <= MAX_MEDIA_FILE_BYTES
    ) {
        return {
            outputBuffer: encoded.data,
            outputFormat: "webp",
            width: encoded.info.width,
            height: encoded.info.height,
        };
    }

    if (resizedFallback.outputBuffer.length <= MAX_MEDIA_FILE_BYTES) {
        return resizedFallback;
    }

    throw new Error("Processed image exceeds the 10 MB storage size limit.");
}

/**
 * Extracts the bucket-relative object path from a Supabase Storage public URL
 * belonging to our portfolio media bucket. Returns null for external/local URLs.
 */
export function extractStoragePathFromUrl(
    url: string | null | undefined,
): string | null {
    if (!url) return null;
    const marker = `/storage/v1/object/public/${PORTFOLIO_MEDIA_BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = url.slice(idx + marker.length).split("?")[0];
    return rawPath ? decodeURIComponent(rawPath) : null;
}

/**
 * Normalizes a full bucket public URL or relative storage path and verifies it
 * lives inside one of the managed portfolio-media folders without path traversal.
 */
export function normalizeManagedStoragePath(
    target: string | null | undefined,
): string | null {
    if (!target) return null;
    const trimmed = target.trim();
    if (!trimmed) return null;

    let candidate: string | null = null;
    if (/^https?:\/\//i.test(trimmed)) {
        candidate = extractStoragePathFromUrl(trimmed);
    } else if (!trimmed.startsWith("/")) {
        candidate = trimmed;
    }

    if (!candidate) return null;
    if (
        candidate.includes("..") ||
        candidate.includes("\\") ||
        candidate.startsWith("/") ||
        candidate.endsWith("/")
    ) {
        return null;
    }

    const isManagedFolder = MANAGED_FOLDER_PREFIXES.some((prefix) =>
        candidate.startsWith(prefix),
    );
    return isManagedFolder ? candidate : null;
}

/**
 * Removes one or more orphaned storage files from the portfolio-media bucket.
 * Accepts either raw storage paths or full public URLs and ignores non-bucket URLs.
 */
export async function deleteStorageObjects(
    supabase: TypedSupabaseClient,
    targets: Array<string | null | undefined>,
): Promise<string[]> {
    const paths = Array.from(
        new Set(
            targets
                .map((target) => {
                    if (!target) return null;
                    if (/^https?:\/\//i.test(target)) {
                        return extractStoragePathFromUrl(target);
                    }
                    if (target.startsWith("/")) {
                        return null;
                    }
                    return target;
                })
                .filter((path): path is string => Boolean(path)),
        ),
    );

    if (paths.length === 0) return [];

    const {error} = await supabase.storage
        .from(PORTFOLIO_MEDIA_BUCKET)
        .remove(paths);

    if (error) {
        console.error(
            "[media-storage] Failed to delete storage objects:",
            paths,
            error.message,
        );
        return [];
    }

    return paths;
}

function getPublicUrlForPath(
    supabase: TypedSupabaseClient,
    storagePath: string,
): string {
    return supabase.storage
        .from(PORTFOLIO_MEDIA_BUCKET)
        .getPublicUrl(storagePath).data.publicUrl;
}

/**
 * Returns only the subset of managed storage paths that are NOT currently
 * referenced by any row in the portfolio database. Fails closed on query error
 * so live referenced assets are never deleted accidentally.
 */
async function filterUnreferencedStoragePaths(
    supabase: TypedSupabaseClient,
    paths: string[],
): Promise<string[]> {
    if (paths.length === 0) return [];

    const referenced = new Set<string>();
    const urlToPath = new Map<string, string>();
    for (const path of paths) {
        urlToPath.set(getPublicUrlForPath(supabase, path), path);
    }

    const byFolder = new Map<string, string[]>();
    for (const path of paths) {
        const folder = MANAGED_FOLDER_PREFIXES.find((prefix) =>
            path.startsWith(prefix),
        );
        if (!folder) {
            referenced.add(path);
            continue;
        }
        const list = byFolder.get(folder) ?? [];
        list.push(path);
        byFolder.set(folder, list);
    }

    const markReferenced = (
        pathValue: string | null | undefined,
        urlValue: string | null | undefined,
    ) => {
        if (pathValue) referenced.add(pathValue);
        if (urlValue) {
            const mapped =
                urlToPath.get(urlValue) ?? extractStoragePathFromUrl(urlValue);
            if (mapped) referenced.add(mapped);
        }
    };

    const checks: Array<Promise<void>> = [];

    const profilePaths = byFolder.get(`${MEDIA_CATEGORY_FOLDERS.profile}/`);
    if (profilePaths?.length) {
        const urls = profilePaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("site_settings")
                        .select("profile_image_path, profile_image_url")
                        .in("profile_image_path", profilePaths),
                    supabase
                        .from("site_settings")
                        .select("profile_image_path, profile_image_url")
                        .in("profile_image_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of profilePaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.profile_image_path, row.profile_image_url);
                }
            })(),
        );
    }

    const companyPaths = byFolder.get(
        `${MEDIA_CATEGORY_FOLDERS["company-logos"]}/`,
    );
    if (companyPaths?.length) {
        const urls = companyPaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("experiences")
                        .select("company_logo_path, company_logo_url")
                        .in("company_logo_path", companyPaths),
                    supabase
                        .from("experiences")
                        .select("company_logo_path, company_logo_url")
                        .in("company_logo_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of companyPaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.company_logo_path, row.company_logo_url);
                }
            })(),
        );
    }

    const educationPaths = byFolder.get(
        `${MEDIA_CATEGORY_FOLDERS["education-logos"]}/`,
    );
    if (educationPaths?.length) {
        const urls = educationPaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("education")
                        .select("institution_logo_path, institution_logo_url")
                        .in("institution_logo_path", educationPaths),
                    supabase
                        .from("education")
                        .select("institution_logo_path, institution_logo_url")
                        .in("institution_logo_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of educationPaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.institution_logo_path, row.institution_logo_url);
                }
            })(),
        );
    }

    const orgPaths = byFolder.get(
        `${MEDIA_CATEGORY_FOLDERS["organization-logos"]}/`,
    );
    if (orgPaths?.length) {
        const urls = orgPaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("achievements")
                        .select("organization_logo_path, organization_logo_url")
                        .in("organization_logo_path", orgPaths),
                    supabase
                        .from("achievements")
                        .select("organization_logo_path, organization_logo_url")
                        .in("organization_logo_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of orgPaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.organization_logo_path, row.organization_logo_url);
                }
            })(),
        );
    }

    const projectPaths = byFolder.get(`${MEDIA_CATEGORY_FOLDERS.projects}/`);
    if (projectPaths?.length) {
        const urls = projectPaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("projects")
                        .select("cover_image_path, cover_image_url")
                        .in("cover_image_path", projectPaths),
                    supabase
                        .from("projects")
                        .select("cover_image_path, cover_image_url")
                        .in("cover_image_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of projectPaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.cover_image_path, row.cover_image_url);
                }
            })(),
        );
    }

    const photoPaths = byFolder.get(`${MEDIA_CATEGORY_FOLDERS.photography}/`);
    if (photoPaths?.length) {
        const urls = photoPaths.map((p) => getPublicUrlForPath(supabase, p));
        checks.push(
            (async () => {
                const [byPath, byUrl, byThumb] = await Promise.all([
                    supabase
                        .from("photos")
                        .select("image_path, image_url, thumbnail_url")
                        .in("image_path", photoPaths),
                    supabase
                        .from("photos")
                        .select("image_path, image_url, thumbnail_url")
                        .in("image_url", urls),
                    supabase
                        .from("photos")
                        .select("image_path, image_url, thumbnail_url")
                        .in("thumbnail_url", urls),
                ]);
                if (byPath.error || byUrl.error || byThumb.error) {
                    for (const p of photoPaths) referenced.add(p);
                    return;
                }
                for (const row of [
                    ...(byPath.data ?? []),
                    ...(byUrl.data ?? []),
                    ...(byThumb.data ?? []),
                ]) {
                    markReferenced(row.image_path, row.image_url);
                    markReferenced(null, row.thumbnail_url);
                }
            })(),
        );
    }

    const achievementMediaPaths = byFolder.get(
        `${MEDIA_CATEGORY_FOLDERS.achievements}/`,
    );
    if (achievementMediaPaths?.length) {
        const urls = achievementMediaPaths.map((p) =>
            getPublicUrlForPath(supabase, p),
        );
        checks.push(
            (async () => {
                const [byPath, byUrl] = await Promise.all([
                    supabase
                        .from("achievement_media")
                        .select("image_path, image_url")
                        .in("image_path", achievementMediaPaths),
                    supabase
                        .from("achievement_media")
                        .select("image_path, image_url")
                        .in("image_url", urls),
                ]);
                if (byPath.error || byUrl.error) {
                    for (const p of achievementMediaPaths) referenced.add(p);
                    return;
                }
                for (const row of [...(byPath.data ?? []), ...(byUrl.data ?? [])]) {
                    markReferenced(row.image_path, row.image_url);
                }
            })(),
        );
    }

    await Promise.all(checks);

    return paths.filter((path) => !referenced.has(path));
}

/**
 * Safely deletes only managed storage objects that are no longer referenced by
 * any database row (e.g. replaced draft uploads or cancelled creations).
 */
export async function deleteUnusedStorageObjects(
    supabase: TypedSupabaseClient,
    targets: Array<string | null | undefined>,
): Promise<string[]> {
    const managedPaths = Array.from(
        new Set(
            targets
                .map((target) => normalizeManagedStoragePath(target))
                .filter((path): path is string => Boolean(path)),
        ),
    );

    if (managedPaths.length === 0) return [];

    const unreferencedPaths = await filterUnreferencedStoragePaths(
        supabase,
        managedPaths,
    );

    if (unreferencedPaths.length === 0) return [];

    return deleteStorageObjects(supabase, unreferencedPaths);
}

/**
 * Generates a collision-free object name inside the private staging bucket.
 */
export function createStagedUploadPath(extension: string): string {
    return `${Date.now()}-${randomUUID()}.${extension}`;
}

/**
 * Strictly validates a temporary staged upload object path so callers cannot
 * traverse folders or reference objects outside the expected staging format.
 */
export function normalizeStagedUploadPath(
    target: string | null | undefined,
): string | null {
    if (!target) return null;
    const trimmed = target.trim();
    if (!STAGED_UPLOAD_PATH_PATTERN.test(trimmed)) {
        return null;
    }
    return trimmed;
}

/**
 * Downloads a raw raster file from the private staging bucket into memory
 * for server-side magic-byte verification, EXIF extraction, and Sharp processing.
 */
export async function downloadStagedUploadBuffer(
    supabase: TypedSupabaseClient,
    stagedPath: string,
): Promise<Buffer> {
    const normalized = normalizeStagedUploadPath(stagedPath);
    if (!normalized) {
        throw new Error("Invalid staged upload path.");
    }

    const {data, error} = await supabase.storage
        .from(UPLOAD_STAGING_BUCKET)
        .download(normalized);

    if (error || !data) {
        throw new Error(
            error?.message
                ? `Failed to read staged upload: ${error.message}`
                : "Staged upload could not be found. Please try uploading again.",
        );
    }

    if (data.size === 0) {
        throw new Error("Uploaded file is empty.");
    }

    if (data.size > MAX_RASTER_UPLOAD_BYTES) {
        throw new Error("File exceeds the 20 MB upload size limit.");
    }

    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
}

/**
 * Deletes one or more validated temporary objects from the private staging bucket.
 */
export async function deleteStagedUploadObjects(
    supabase: TypedSupabaseClient,
    targets: Array<string | null | undefined>,
): Promise<string[]> {
    const paths = Array.from(
        new Set(
            targets
                .map((target) => normalizeStagedUploadPath(target))
                .filter((path): path is string => Boolean(path)),
        ),
    );

    if (paths.length === 0) return [];

    const {error} = await supabase.storage
        .from(UPLOAD_STAGING_BUCKET)
        .remove(paths);

    if (error) {
        console.error(
            "[media-storage] Failed to delete staged uploads:",
            paths,
            error.message,
        );
        return [];
    }

    return paths;
}

/**
 * Best-effort background sweep that deletes abandoned staged uploads older
 * than STALE_STAGED_UPLOAD_AGE_MS (e.g. if a browser crashed mid-upload).
 */
export async function sweepStaleStagedUploads(
    supabase: TypedSupabaseClient,
    maxAgeMs = STALE_STAGED_UPLOAD_AGE_MS,
): Promise<void> {
    try {
        const {data, error} = await supabase.storage
            .from(UPLOAD_STAGING_BUCKET)
            .list("", {
                limit: 50,
                sortBy: {column: "created_at", order: "asc"},
            });

        if (error || !data || data.length === 0) return;

        const cutoffMs = Date.now() - maxAgeMs;
        const expiredPaths: string[] = [];

        for (const item of data) {
            const normalized = normalizeStagedUploadPath(item.name);
            if (!normalized) continue;

            const match = STAGED_UPLOAD_PATH_PATTERN.exec(normalized);
            const filenameTs = match ? Number(match[1]) : Number.NaN;
            const createdTs = item.created_at
                ? Date.parse(item.created_at)
                : Number.NaN;
            const effectiveTs = Number.isFinite(createdTs)
                ? createdTs
                : filenameTs;

            if (Number.isFinite(effectiveTs) && effectiveTs < cutoffMs) {
                expiredPaths.push(normalized);
            }
        }

        if (expiredPaths.length > 0) {
            await deleteStagedUploadObjects(supabase, expiredPaths);
        }
    } catch {
        // Best-effort maintenance sweep; never propagate errors.
    }
}
