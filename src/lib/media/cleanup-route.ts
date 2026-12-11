import "server-only";

import { NextResponse } from "next/server";
import { deleteUnusedStorageObjects } from "@/lib/media/storage";
import { verifyAdminSession } from "@/lib/supabase/auth";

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
    return NextResponse.json({ ok: false, error: auth.error }, { status });
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    body = rawText ? JSON.parse(rawText) : null;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const rawTargets =
    body &&
    typeof body === "object" &&
    "targets" in body &&
    Array.isArray((body as { targets?: unknown }).targets)
      ? (body as { targets: unknown[] }).targets
      : null;

  if (!rawTargets) {
    return NextResponse.json(
      { ok: false, error: "A targets array is required." },
      { status: 400 },
    );
  }

  const targets = rawTargets
    .filter((item): item is string => typeof item === "string")
    .slice(0, MAX_CLEANUP_TARGETS);

  const deleted = await deleteUnusedStorageObjects(auth.supabase, targets);

  return NextResponse.json({ ok: true, deleted }, { status: 200 });
}
