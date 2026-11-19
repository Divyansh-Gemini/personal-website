import {NextResponse} from "next/server";
import {
    sanitizeContactPayload,
    validateContactPayload,
} from "@/lib/validation/contact";
import type {ContactFormPayload} from "@/types/portfolio";

export async function POST(request: Request) {
    let rawBody: unknown;

    try {
        rawBody = await request.json();
    } catch {
        return NextResponse.json(
            {ok: false, message: "Invalid request payload."},
            {status: 400},
        );
    }

    if (!rawBody || typeof rawBody !== "object") {
        return NextResponse.json(
            {ok: false, message: "Invalid request payload."},
            {status: 400},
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
            {status: 400},
        );
    }

    // TODO(backend): Check database-backed daily rate limit (max 10/day),
    // persist message in Supabase `contact_messages`, then trigger EmailJS notification
    // without losing the stored message if email delivery fails.

    return NextResponse.json(
        {
            ok: true,
            message: "Thanks for reaching out! Your message has been received.",
        },
        {status: 200},
    );
}
