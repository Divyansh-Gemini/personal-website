"use client";

import {createClient, type SupabaseClient} from "@supabase/supabase-js";
import {
    getSupabaseAnonKey,
    getSupabaseUrl,
    PORTFOLIO_MEDIA_BUCKET,
    UPLOAD_STAGING_BUCKET,
} from "@/lib/supabase/config";

const BUCKET_PUBLIC_MARKER = `/storage/v1/object/public/${PORTFOLIO_MEDIA_BUCKET}/`;

let browserStorageClient: SupabaseClient | null = null;

function getBrowserStorageClient(): SupabaseClient {
    if (browserStorageClient) return browserStorageClient;

    const url = getSupabaseUrl();
    const anonKey = getSupabaseAnonKey();

    if (!url || !anonKey) {
        throw new Error("Supabase Storage is not configured.");
    }

    browserStorageClient = createClient(url, anonKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
    });

    return browserStorageClient;
}

/**
 * Uploads a raw raster file directly from the browser to the private Supabase
 * staging bucket using a single-use signed upload token, bypassing Vercel's
 * 4.5 MB serverless request body limit.
 */
export async function uploadFileToStagedStorage(
    path: string,
    token: string,
    file: File,
): Promise<void> {
    const client = getBrowserStorageClient();
    const {error} = await client.storage
        .from(UPLOAD_STAGING_BUCKET)
        .uploadToSignedUrl(path, token, file, {
            contentType: file.type,
        });

    if (error) {
        throw new Error(
            error.message
                ? `Direct storage upload failed: ${error.message}`
                : "Direct storage upload failed. Please try again.",
        );
    }
}

function isManagedCleanupTarget(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (
        trimmed.startsWith("blob:") ||
        trimmed.startsWith("data:") ||
        trimmed.startsWith("/")
    ) {
        return false;
    }
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed.includes(BUCKET_PUBLIC_MARKER);
    }
    return true;
}

async function sendCleanupPayload(
    payload: string,
    options?: { useBeacon?: boolean },
): Promise<void> {
    if (
        options?.useBeacon &&
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
    ) {
        const blob = new Blob([payload], {type: "application/json"});
        if (navigator.sendBeacon("/api/admin/upload/cleanup", blob)) {
            return;
        }
    }

    try {
        await fetch("/api/admin/upload", {
            method: "DELETE",
            headers: {"Content-Type": "application/json"},
            body: payload,
            keepalive: true,
        });
    } catch {
        // Best-effort background cleanup; never disrupt the admin UI flow.
    }
}

/**
 * Requests deletion of one or more unused uploaded images from Supabase Storage.
 * The server verifies admin auth and ensures only unreferenced objects are deleted.
 */
export async function cleanupUnusedUploads(
    targets: Array<string | null | undefined>,
    options?: { useBeacon?: boolean },
): Promise<void> {
    const validTargets = Array.from(
        new Set(
            targets.filter(
                (target): target is string =>
                    typeof target === "string" && isManagedCleanupTarget(target),
            ),
        ),
    );

    if (validTargets.length === 0) return;

    await sendCleanupPayload(JSON.stringify({targets: validTargets}), options);
}

/**
 * Best-effort cleanup for temporary staged uploads if the browser aborts or
 * fails between direct storage upload and server finalization.
 */
export async function cleanupStagedUploads(
    stagedPaths: Array<string | null | undefined>,
    options?: { useBeacon?: boolean },
): Promise<void> {
    const validPaths = Array.from(
        new Set(
            stagedPaths
                .map((path) => (typeof path === "string" ? path.trim() : ""))
                .filter(Boolean),
        ),
    );

    if (validPaths.length === 0) return;

    await sendCleanupPayload(
        JSON.stringify({stagedTargets: validPaths}),
        options,
    );
}
