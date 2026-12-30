import "server-only";

import {NextResponse} from "next/server";
import {
    deleteStagedUploadObjects,
    deleteUnusedStorageObjects,
} from "@/lib/media/storage";
import {verifyAdminSession} from "@/lib/supabase/auth";

const MAX_CLEANUP_TARGETS = 50;

export async function handleUnusedMediaCleanupRequest(request: Request) {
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
        const rawText = await request.text();
        body = rawText ? JSON.parse(rawText) : null;
    } catch {
        return NextResponse.json(
            {ok: false, error: "Invalid JSON payload."},
            {status: 400},
        );
    }

    const record =
        body && typeof body === "object"
            ? (body as { targets?: unknown; stagedTargets?: unknown })
            : null;

    const rawTargets =
        record && Array.isArray(record.targets) ? record.targets : null;
    const rawStagedTargets =
        record && Array.isArray(record.stagedTargets) ? record.stagedTargets : null;

    if (!rawTargets && !rawStagedTargets) {
        return NextResponse.json(
            {ok: false, error: "A targets or stagedTargets array is required."},
            {status: 400},
        );
    }

    const targets = (rawTargets ?? [])
        .filter((item): item is string => typeof item === "string")
        .slice(0, MAX_CLEANUP_TARGETS);

    const stagedTargets = (rawStagedTargets ?? [])
        .filter((item): item is string => typeof item === "string")
        .slice(0, MAX_CLEANUP_TARGETS);

    const [deleted, deletedStaged] = await Promise.all([
        targets.length > 0
            ? deleteUnusedStorageObjects(auth.supabase, targets)
            : Promise.resolve([]),
        stagedTargets.length > 0
            ? deleteStagedUploadObjects(auth.supabase, stagedTargets)
            : Promise.resolve([]),
    ]);

    return NextResponse.json(
        {ok: true, deleted, deletedStaged},
        {status: 200},
    );
}
