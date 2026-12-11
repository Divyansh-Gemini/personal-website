import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import {
  sanitizeContactPayload,
  validateContactPayload,
} from "@/lib/validation/contact";
import type { ContactFormPayload } from "@/types/portfolio";

const DEVICE_COOKIE_NAME = "dg_contact_device";
const DAILY_CONTACT_LIMIT = 10;

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown-ip"
  );
}

function buildRateLimitHash(ip: string, deviceId: string): string {
  return createHash("sha256")
    .update(`contact-v1:${ip}:${deviceId}`)
    .digest("hex");
}

/**
 * Triggers optional EmailJS notification server-side.
 * Failure is logged but intentionally never fails the visitor's response
 * because the message is already safely persisted in Supabase.
 */
async function triggerEmailJsNotification(
  payload: ContactFormPayload,
): Promise<void> {
  const serviceId = process.env.EMAILJS_SERVICE_ID?.trim();
  const templateId = process.env.EMAILJS_TEMPLATE_ID?.trim();
  const publicKey = process.env.EMAILJS_PUBLIC_KEY?.trim();
  const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();

  if (!serviceId || !templateId || !publicKey) {
    return;
  }

  try {
    const body: Record<string, unknown> = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        from_name: payload.name,
        from_email: payload.email,
        message: payload.message,
      },
    };

    if (privateKey) {
      body.accessToken = privateKey;
    }

    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      console.error(
        `[contact] EmailJS notification failed with status ${res.status}${errorText ? `: ${errorText}` : ""}`,
      );
    }
  } catch (error) {
    console.error("[contact] EmailJS notification error:", error);
  }
}

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      { ok: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  const sanitized = sanitizeContactPayload(
    rawBody as Partial<ContactFormPayload>,
  );
  const validation = validateContactPayload(sanitized);

  if (!validation.valid) {
    return NextResponse.json(
      {
        ok: false,
        message: "Please review the highlighted fields and try again.",
        errors: validation.errors,
      },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  let deviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  let issuedNewCookie = false;

  if (!deviceId || deviceId.length < 16) {
    deviceId = randomUUID();
    issuedNewCookie = true;
  }

  const supabase = createPublicSupabaseClient();

  if (supabase) {
    const identifierHash = buildRateLimitHash(
      extractClientIp(request),
      deviceId,
    );

    const { data, error } = await supabase.rpc("submit_contact_message", {
      p_identifier_hash: identifierHash,
      p_name: sanitized.name,
      p_email: sanitized.email,
      p_message: sanitized.message,
      p_daily_limit: DAILY_CONTACT_LIMIT,
    });

    if (error) {
      console.error("[contact] Failed to store contact message:", error.message);
      return NextResponse.json(
        {
          ok: false,
          message:
            "We couldn't submit your message right now. Please try again shortly.",
        },
        { status: 500 },
      );
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (!result?.allowed) {
      const rateLimitResponse = NextResponse.json(
        {
          ok: false,
          message:
            "You have reached the daily message limit. Please try again tomorrow.",
        },
        { status: 429 },
      );
      if (issuedNewCookie) {
        rateLimitResponse.cookies.set(DEVICE_COOKIE_NAME, deviceId, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return rateLimitResponse;
    }

    // Trigger EmailJS after persistence — failure must never lose the stored message.
    await triggerEmailJsNotification(sanitized);

    revalidatePath("/admin");
    revalidatePath("/admin/messages");
  }

  const response = NextResponse.json(
    {
      ok: true,
      message: "Thanks for reaching out! Your message has been received.",
    },
    { status: 200 },
  );

  if (issuedNewCookie) {
    response.cookies.set(DEVICE_COOKIE_NAME, deviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}
