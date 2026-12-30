import {after, NextResponse} from "next/server";
import {
    ALLOWED_IMAGE_MIME_TYPES,
    getRasterExtensionForMimeType,
    isValidMediaCategory,
    MAX_RASTER_UPLOAD_BYTES,
    SVG_MIME_TYPE,
} from "@/lib/media/categories";
import {
    createStagedUploadPath,
    sweepStaleStagedUploads,
} from "@/lib/media/storage";
import {verifyAdminSession} from "@/lib/supabase/auth";
import {UPLOAD_STAGING_BUCKET} from "@/lib/supabase/config";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
    const auth = await verifyAdminSession();

    if (!auth.ok) {
        const status =
            auth.reason === "unauthenticated"
                ? 401
                : auth.reason === "forbidden"
                    ? 403
                    : 503;
        return NextResponse.json({ok: false, error: auth.error}, {status});
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            {ok: false, error: "Invalid JSON payload."},
            {status: 400},
        );
    }

    const record =
        body && typeof body === "object"
            ? (body as {
                category?: unknown;
                mimeType?: unknown;
                size?: unknown;
            })
            : null;

    const rawCategory =
        typeof record?.category === "string" ? record.category : "";
    const rawMimeType =
        typeof record?.mimeType === "string"
            ? record.mimeType.trim().toLowerCase()
            : "";
    const rawSize = typeof record?.size === "number" ? record.size : Number.NaN;

    if (!isValidMediaCategory(rawCategory)) {
        return NextResponse.json(
            {ok: false, error: "Invalid media category."},
            {status: 400},
        );
    }

    if (rawMimeType === SVG_MIME_TYPE) {
        return NextResponse.json(
            {ok: false, error: "SVG files must be uploaded directly."},
            {status: 400},
        );
    }

    const extension = getRasterExtensionForMimeType(rawMimeType);
    if (!ALLOWED_IMAGE_MIME_TYPES.has(rawMimeType) || !extension) {
        return NextResponse.json(
            {
                ok: false,
                error:
                    "Unsupported image format. Only PNG, JPG, WebP, and AVIF images can be staged.",
            },
            {status: 400},
        );
    }

    if (
        !Number.isFinite(rawSize) ||
        rawSize <= 0 ||
        rawSize > MAX_RASTER_UPLOAD_BYTES
    ) {
        return NextResponse.json(
            {ok: false, error: "File exceeds the 20 MB upload size limit."},
            {status: 400},
        );
    }

    const stagedPath = createStagedUploadPath(extension);

    const {data, error} = await auth.supabase.storage
        .from(UPLOAD_STAGING_BUCKET)
        .createSignedUploadUrl(stagedPath);

    if (error || !data?.token || !data?.path) {
        console.error(
            "[media-upload-presign] Failed to create signed upload URL:",
            error?.message,
        );
        return NextResponse.json(
            {
                ok: false,
                error: error?.message?.toLowerCase().includes("bucket")
                    ? "Upload staging bucket is not configured. Run migration 006_add_upload_staging_bucket.sql in Supabase."
                    : "Could not initialize direct upload. Please try again.",
            },
            {status: 500},
        );
    }

    after(async () => {
        await sweepStaleStagedUploads(auth.supabase);
    });

    return NextResponse.json(
        {
            ok: true,
            path: data.path,
            token: data.token,
        },
        {status: 200},
    );
}
