import "server-only";

import exifr from "exifr";
import type {Metadata} from "sharp";
import type {ExtractedPhotoMetadata} from "@/lib/media/types";

type RawTagRecord = Record<string, unknown>;

const EMPTY_METADATA: ExtractedPhotoMetadata = {
    location: null,
    captureDate: null,
    captureTime: null,
    camera: null,
    lens: null,
    focalLength: null,
    aperture: null,
    shutterSpeed: null,
    iso: null,
};

const BRAND_NORMALIZATIONS: Record<string, string> = {
    "nikon corporation": "Nikon",
    nikon: "Nikon",
    sony: "Sony",
    "sony corporation": "Sony",
    canon: "Canon",
    "canon inc.": "Canon",
    fujifilm: "Fujifilm",
    "fuji photo film co., ltd.": "Fujifilm",
    "olympus corporation": "Olympus",
    "olympus imaging corp.": "Olympus",
    "om digital solutions": "OM System",
    panasonic: "Panasonic",
    "leica camera ag": "Leica",
    leica: "Leica",
    hasselblad: "Hasselblad",
    "ricoh imaging company, ltd.": "Ricoh",
    pentax: "Pentax",
    sigma: "Sigma",
    apple: "Apple",
    google: "Google",
    samsung: "Samsung",
    xiaomi: "Xiaomi",
    oneplus: "OnePlus",
    nothing: "Nothing",
    motorola: "Motorola",
    huawei: "Huawei",
    oppo: "OPPO",
    vivo: "vivo",
    realme: "realme",
    dji: "DJI",
    gopro: "GoPro",
};

const IGNORED_TEXT_VALUES = new Set([
    "",
    "-",
    "--",
    "---",
    "----",
    "n/a",
    "na",
    "none",
    "unknown",
    "undefined",
    "0.0 mm f/0.0",
    "0mm f/0",
]);

function cleanText(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const cleaned = value
        .replace(/\u0000/g, "")
        .replace(/\s+/g, " ")
        .trim();
    if (!cleaned || IGNORED_TEXT_VALUES.has(cleaned.toLowerCase())) {
        return null;
    }
    return cleaned;
}

function toFiniteNumber(value: unknown): number | null {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
    }
    if (Array.isArray(value) && value.length > 0) {
        return toFiniteNumber(value[0]);
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        const fracMatch = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(trimmed);
        if (fracMatch) {
            const num = Number(fracMatch[1]);
            const den = Number(fracMatch[2]);
            if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
                return num / den;
            }
            return null;
        }
        const parsed = Number(trimmed);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function formatTrimmedDecimal(value: number, maxDecimals = 1): string {
    const fixed = value.toFixed(maxDecimals);
    return fixed.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}

function normalizeBrand(rawMake: string): string {
    const key = rawMake.toLowerCase();
    if (key in BRAND_NORMALIZATIONS) {
        return BRAND_NORMALIZATIONS[key];
    }
    return rawMake;
}

function extractCamera(tags: RawTagRecord): string | null {
    const rawMake = cleanText(tags.Make);
    const rawModel = cleanText(tags.Model);

    if (!rawMake && !rawModel) return null;

    const make = rawMake ? normalizeBrand(rawMake) : null;
    if (!rawModel) return make;
    if (!make) return rawModel;

    const modelLower = rawModel.toLowerCase();
    const makeLower = make.toLowerCase();

    if (modelLower.startsWith(makeLower)) {
        const rest = rawModel.slice(make.length).trim();
        return rest ? `${make} ${rest}` : make;
    }

    // Some makers (e.g. Redmi / POCO under Xiaomi) include a distinct sub-brand in Model.
    if (
        makeLower === "xiaomi" &&
        (modelLower.startsWith("redmi") || modelLower.startsWith("poco"))
    ) {
        return rawModel;
    }

    return `${make} ${rawModel}`;
}

function formatLensSpecification(spec: unknown): string | null {
    if (!Array.isArray(spec) || spec.length < 4) return null;
    const minFocal = toFiniteNumber(spec[0]);
    const maxFocal = toFiniteNumber(spec[1]);
    const minF = toFiniteNumber(spec[2]);
    const maxF = toFiniteNumber(spec[3]);

    if (!minFocal || minFocal <= 0 || !maxFocal || maxFocal <= 0) return null;

    const focalPart =
        Math.abs(minFocal - maxFocal) < 0.05
            ? `${formatTrimmedDecimal(minFocal)}mm`
            : `${formatTrimmedDecimal(minFocal)}-${formatTrimmedDecimal(maxFocal)}mm`;

    if (minF && minF > 0) {
        const aperturePart =
            maxF && maxF > 0 && Math.abs(minF - maxF) >= 0.05
                ? `f/${formatTrimmedDecimal(minF)}-${formatTrimmedDecimal(maxF)}`
                : `f/${formatTrimmedDecimal(minF)}`;
        return `${focalPart} ${aperturePart}`;
    }

    return focalPart;
}

function extractLens(tags: RawTagRecord): string | null {
    const lensMakeRaw = cleanText(tags.LensMake);
    const lensModel =
        cleanText(tags.LensModel) ??
        cleanText(tags.Lens) ??
        cleanText(tags.LensInfo) ??
        formatLensSpecification(tags.LensSpecification);

    if (!lensModel) return null;
    if (!lensMakeRaw) return lensModel;

    const lensMake = normalizeBrand(lensMakeRaw);
    const lensLower = lensModel.toLowerCase();
    if (lensLower.includes(lensMake.toLowerCase())) {
        return lensModel;
    }

    // Avoid noisy prefixes when smartphone LensModel already includes the phone model.
    const cameraModel = cleanText(tags.Model);
    if (cameraModel && lensLower.includes(cameraModel.toLowerCase())) {
        return lensModel;
    }

    return `${lensMake} ${lensModel}`;
}

function extractCaptureDateTime(tags: RawTagRecord): {
    captureDate: string | null;
    captureTime: string | null;
} {
    const candidates = [
        tags.DateTimeOriginal,
        tags.CreateDate,
        tags.DateTimeDigitized,
        tags.ModifyDate,
    ];

    for (const candidate of candidates) {
        if (typeof candidate === "string") {
            // Matches EXIF "YYYY:MM:DD HH:MM:SS" and ISO "YYYY-MM-DDTHH:MM:SS..."
            const match =
                /^(\d{4})[:/-](\d{2})[:/-](\d{2})(?:[T\s]+(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(
                    candidate.trim(),
                );
            if (match) {
                const year = Number(match[1]);
                const month = Number(match[2]);
                const day = Number(match[3]);
                if (
                    year >= 1900 &&
                    year <= 2100 &&
                    month >= 1 &&
                    month <= 12 &&
                    day >= 1 &&
                    day <= 31
                ) {
                    const check = new Date(Date.UTC(year, month - 1, day));
                    if (
                        check.getUTCFullYear() === year &&
                        check.getUTCMonth() === month - 1 &&
                        check.getUTCDate() === day
                    ) {
                        const captureDate = `${match[1]}-${match[2]}-${match[3]}`;
                        let captureTime: string | null = null;
                        if (match[4] !== undefined && match[5] !== undefined) {
                            const hour = Number(match[4]);
                            const minute = Number(match[5]);
                            const second = match[6] !== undefined ? Number(match[6]) : 0;
                            if (
                                hour >= 0 &&
                                hour <= 23 &&
                                minute >= 0 &&
                                minute <= 59 &&
                                second >= 0 &&
                                second <= 59
                            ) {
                                captureTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
                            }
                        }
                        return {captureDate, captureTime};
                    }
                }
            }
        } else if (candidate instanceof Date && !Number.isNaN(candidate.getTime())) {
            const year = candidate.getFullYear();
            const month = candidate.getMonth() + 1;
            const day = candidate.getDate();
            if (year >= 1900 && year <= 2100) {
                const captureDate = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const captureTime = `${String(candidate.getHours()).padStart(2, "0")}:${String(candidate.getMinutes()).padStart(2, "0")}:${String(candidate.getSeconds()).padStart(2, "0")}`;
                return {captureDate, captureTime};
            }
        }
    }

    return {captureDate: null, captureTime: null};
}

/**
 * Computes 35mm-equivalent focal length:
 * 1. Direct EXIF `FocalLengthIn35mmFormat` (tag 0xA405).
 * 2. Derived from physical `FocalLength` + focal-plane sensor size when valid.
 * 3. Falls back to physical `FocalLength` if 35mm equivalent cannot be determined.
 */
function extractFocalLength35mm(
    tags: RawTagRecord,
    sharpMeta: Metadata,
): string | null {
    const direct35mm =
        toFiniteNumber(tags.FocalLengthIn35mmFormat) ??
        toFiniteNumber(tags.FocalLengthIn35mmFilm);

    if (direct35mm && direct35mm >= 4 && direct35mm <= 2000) {
        return `${Math.round(direct35mm)}mm`;
    }

    const physicalFocal = toFiniteNumber(tags.FocalLength);
    if (!physicalFocal || physicalFocal <= 0 || physicalFocal > 2000) {
        return null;
    }

    const fpX = toFiniteNumber(tags.FocalPlaneXResolution);
    const fpY = toFiniteNumber(tags.FocalPlaneYResolution);
    const unitRaw = tags.FocalPlaneResolutionUnit;
    const imgW =
        toFiniteNumber(tags.ExifImageWidth) ??
        toFiniteNumber(tags.PixelXDimension) ??
        sharpMeta.width ??
        null;
    const imgH =
        toFiniteNumber(tags.ExifImageHeight) ??
        toFiniteNumber(tags.PixelYDimension) ??
        sharpMeta.height ??
        null;

    if (fpX && fpY && fpX > 0 && fpY > 0 && imgW && imgH && imgW > 0 && imgH > 0) {
        const unitMm = resolveFocalPlaneUnitMm(unitRaw);
        if (unitMm) {
            const sensorW = (imgW / fpX) * unitMm;
            const sensorH = (imgH / fpY) * unitMm;
            const diagonalMm = Math.hypot(sensorW, sensorH);
            // Sanity check: smartphone (~4mm) to medium format (~55mm) sensor diagonal.
            if (diagonalMm >= 3 && diagonalMm <= 60) {
                const cropFactor = 43.2666 / diagonalMm;
                if (cropFactor >= 0.6 && cropFactor <= 12) {
                    const equiv = physicalFocal * cropFactor;
                    if (equiv >= 4 && equiv <= 2000) {
                        return `${Math.round(equiv)}mm`;
                    }
                }
            }
        }
    }

    const rounded =
        Math.abs(physicalFocal - Math.round(physicalFocal)) < 0.05
            ? String(Math.round(physicalFocal))
            : formatTrimmedDecimal(physicalFocal, 1);
    return `${rounded}mm`;
}

function resolveFocalPlaneUnitMm(unit: unknown): number | null {
    if (unit === 2 || unit === "inches" || unit === "inch") return 25.4;
    if (unit === 3 || unit === "cm" || unit === "centimeter") return 10;
    if (unit === 4 || unit === "mm" || unit === "millimeter") return 1;
    if (unit === 5 || unit === "um" || unit === "micrometer") return 0.001;
    return null;
}

function extractAperture(tags: RawTagRecord): string | null {
    let fNumber = toFiniteNumber(tags.FNumber);
    if (!fNumber || fNumber <= 0) {
        const apex = toFiniteNumber(tags.ApertureValue);
        if (apex !== null && apex >= 0 && apex <= 14) {
            fNumber = Math.pow(2, apex / 2);
        }
    }

    if (!fNumber || fNumber <= 0 || fNumber > 128) return null;
    return `f/${formatTrimmedDecimal(fNumber, 1)}`;
}

function extractShutterSpeed(tags: RawTagRecord): string | null {
    let exposureTime = toFiniteNumber(tags.ExposureTime);
    if (!exposureTime || exposureTime <= 0) {
        const apex = toFiniteNumber(tags.ShutterSpeedValue);
        if (apex !== null && apex >= -10 && apex <= 20) {
            exposureTime = Math.pow(2, -apex);
        }
    }

    if (!exposureTime || exposureTime <= 0 || exposureTime > 3600) return null;

    if (exposureTime >= 1) {
        return `${formatTrimmedDecimal(exposureTime, 1)}s`;
    }

    const inv = 1 / exposureTime;
    const roundedInv = Math.round(inv);

    if (exposureTime >= 0.4 && Math.abs(inv - roundedInv) > 0.1) {
        return `${formatTrimmedDecimal(exposureTime, 1)}s`;
    }

    if (roundedInv >= 2) {
        return `1/${roundedInv}s`;
    }

    return `${formatTrimmedDecimal(exposureTime, 2)}s`;
}

function extractIso(tags: RawTagRecord): string | null {
    const candidates = [
        tags.ISO,
        tags.ISOSpeedRatings,
        tags.PhotographicSensitivity,
        tags.RecommendedExposureIndex,
    ];

    for (const candidate of candidates) {
        const iso = toFiniteNumber(candidate);
        if (iso && iso >= 1 && iso <= 4096000) {
            return String(Math.round(iso));
        }
    }

    return null;
}

function joinUniqueLocationParts(parts: Array<string | null | undefined>): string | null {
    const result: string[] = [];
    const seen = new Set<string>();

    for (const part of parts) {
        const cleaned = cleanText(part);
        if (!cleaned) continue;
        const key = cleaned.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(cleaned);
    }

    return result.length > 0 ? result.join(", ") : null;
}

function extractEmbeddedTextLocation(tags: RawTagRecord): string | null {
    const sublocation = cleanText(tags.Sublocation) ?? cleanText(tags.Location);
    const city = cleanText(tags.City);
    const state = cleanText(tags.State) ?? cleanText(tags.ProvinceState);
    const country =
        cleanText(tags.Country) ??
        cleanText(tags.CountryName) ??
        cleanText(tags.CountryPrimaryLocationName);

    if (!sublocation && !city && !state && !country) return null;

    // Keep concise: prefer "Sublocation, City, Country" or "City, Country" / "State, Country".
    if (sublocation || city) {
        return joinUniqueLocationParts([sublocation, city, country ?? state]);
    }
    return joinUniqueLocationParts([state, country]);
}

async function reverseGeocodeCoordinates(
    latitude: number,
    longitude: number,
): Promise<string | null> {
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180 ||
        (Math.abs(latitude) < 1e-6 && Math.abs(longitude) < 1e-6)
    ) {
        return null;
    }

    try {
        const url = new URL("https://nominatim.openstreetmap.org/reverse");
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("lat", latitude.toFixed(5));
        url.searchParams.set("lon", longitude.toFixed(5));
        url.searchParams.set("zoom", "14");
        url.searchParams.set("accept-language", "en");

        const response = await fetch(url.toString(), {
            headers: {
                Accept: "application/json",
                "User-Agent": "PersonalPortfolioAdmin/2.0 (photo-metadata-autofill)",
            },
            signal: AbortSignal.timeout(2500),
            cache: "no-store",
        });

        if (!response.ok) return null;

        const payload = (await response.json()) as {
            address?: {
                tourism?: string;
                natural?: string;
                neighbourhood?: string;
                suburb?: string;
                village?: string;
                town?: string;
                city?: string;
                municipality?: string;
                county?: string;
                state_district?: string;
                state?: string;
                country?: string;
            };
        };

        const addr = payload.address;
        if (!addr) return null;

        const locality =
            addr.city ??
            addr.town ??
            addr.village ??
            addr.municipality ??
            addr.state_district ??
            addr.county ??
            addr.state;

        const landmark = addr.tourism ?? addr.natural;

        if (landmark && locality) {
            return joinUniqueLocationParts([landmark, locality, addr.country]);
        }

        return joinUniqueLocationParts([locality, addr.country ?? addr.state]);
    } catch {
        return null;
    }
}

async function parseRawMetadataTags(
    inputBuffer: Buffer,
    sharpMeta: Metadata,
): Promise<RawTagRecord | null> {
    const options = {
        tiff: true,
        exif: true,
        gps: true,
        iptc: true,
        xmp: true,
        reviveValues: false,
        mergeOutput: true,
    };

    let merged: RawTagRecord | null = null;

    try {
        const parsed = (await exifr.parse(inputBuffer, options)) as
            | RawTagRecord
            | undefined
            | null;
        if (parsed && typeof parsed === "object") {
            merged = {...parsed};
        }
    } catch {
        // Fall through to Sharp's raw EXIF/XMP buffers (e.g. WebP containers).
    }

    // Fallback for formats exifr does not directly container-parse (such as WebP).
    if (!merged && sharpMeta.exif) {
        try {
            let exifBuf = sharpMeta.exif;
            if (exifBuf.subarray(0, 6).toString("ascii") === "Exif\0\0") {
                exifBuf = exifBuf.subarray(6);
            }
            const parsed = (await exifr.parse(exifBuf, options)) as
                | RawTagRecord
                | undefined
                | null;
            if (parsed && typeof parsed === "object") {
                merged = {...parsed};
            }
        } catch {
            // Ignore malformed EXIF segments.
        }
    }

    if (sharpMeta.xmp && (!merged || (!merged.City && !merged.LensModel))) {
        try {
            const parsedXmp = (await exifr.sidecar(sharpMeta.xmp, options)) as
                | RawTagRecord
                | undefined
                | null;
            if (parsedXmp && typeof parsedXmp === "object") {
                merged = {...parsedXmp, ...(merged ?? {})};
            }
        } catch {
            // Ignore malformed XMP segments.
        }
    }

    return merged;
}

/**
 * Extracts photography EXIF, IPTC, XMP, and GPS location metadata from an
 * original image buffer before compression/conversion strips metadata.
 * Never throws so upload never fails due to unreadable/missing EXIF.
 */
export async function extractPhotoMetadata(
    inputBuffer: Buffer,
    sharpMeta: Metadata,
): Promise<ExtractedPhotoMetadata> {
    try {
        const tags = await parseRawMetadataTags(inputBuffer, sharpMeta);
        if (!tags) return {...EMPTY_METADATA};

        let location = extractEmbeddedTextLocation(tags);
        if (!location) {
            const lat = toFiniteNumber(tags.latitude);
            const lon = toFiniteNumber(tags.longitude);
            if (lat !== null && lon !== null) {
                location = await reverseGeocodeCoordinates(lat, lon);
            }
        }

        const {captureDate, captureTime} = extractCaptureDateTime(tags);

        return {
            location,
            captureDate,
            captureTime,
            camera: extractCamera(tags),
            lens: extractLens(tags),
            focalLength: extractFocalLength35mm(tags, sharpMeta),
            aperture: extractAperture(tags),
            shutterSpeed: extractShutterSpeed(tags),
            iso: extractIso(tags),
        };
    } catch {
        return {...EMPTY_METADATA};
    }
}
