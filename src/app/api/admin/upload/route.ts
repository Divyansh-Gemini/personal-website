import {NextResponse} from "next/server";
import {isValidMediaCategory} from "@/lib/media/categories";
import {handleUnusedMediaCleanupRequest} from "@/lib/media/cleanup-route";
import {
    deleteStagedUploadObjects,
    downloadStagedUploadBuffer,
    normalizeStagedUploadPath,
    processAndUploadMedia,
} from "@/lib/media/storage";
import {verifyAdminSession} from "@/lib/supabase/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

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

    const contentType = request.headers.get("content-type") ?? "";

    // Staged direct-to-Storage mode for large raster files (> 3.5 MB up to 20 MiB).
    if (contentType.includes("application/json")) {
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
                ? (body as { category?: unknown; stagedPath?: unknown })
                : null;
        const rawCategory =
            typeof record?.category === "string" ? record.category : "";
        const rawStagedPath =
            typeof record?.stagedPath === "string" ? record.stagedPath : "";

        if (!isValidMediaCategory(rawCategory)) {
            return NextResponse.json(
                {ok: false, error: "Invalid media category."},
                {status: 400},
            );
        }

        const stagedPath = normalizeStagedUploadPath(rawStagedPath);
        if (!stagedPath) {
            return NextResponse.json(
                {ok: false, error: "Invalid staged upload reference."},
                {status: 400},
            );
        }

        try {
            const buffer = await downloadStagedUploadBuffer(
                auth.supabase,
                stagedPath,
            );
            const result = await processAndUploadMedia(
                auth.supabase,
                buffer,
                rawCategory,
            );

            return NextResponse.json({ok: true, ...result}, {status: 200});
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Image upload failed.";
            return NextResponse.json({ok: false, error: message}, {status: 400});
        } finally {
            await deleteStagedUploadObjects(auth.supabase, [stagedPath]);
        }
    }

    // Direct multipart mode for small images (<= 3.5 MB) and all SVG logos.
    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        return NextResponse.json(
            {ok: false, error: "Invalid multipart form data."},
            {status: 400},
        );
    }

    const file = formData.get("file");
    const rawCategory = String(formData.get("category") ?? "");

    if (!(file instanceof File)) {
        return NextResponse.json(
            {ok: false, error: "An image file is required."},
            {status: 400},
        );
    }

    if (!isValidMediaCategory(rawCategory)) {
        return NextResponse.json(
            {ok: false, error: "Invalid media category."},
            {status: 400},
        );
    }

    try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const result = await processAndUploadMedia(
            auth.supabase,
            buffer,
            rawCategory,
        );

        return NextResponse.json({ok: true, ...result}, {status: 200});
    } catch (error) {
        const message =
            error instanceof Error ? error.message : "Image upload failed.";
        return NextResponse.json({ok: false, error: message}, {status: 400});
    }
}

export async function DELETE(request: Request) {
    return handleUnusedMediaCleanupRequest(request);
}
