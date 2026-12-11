import {revalidatePath} from "next/cache";
import {NextResponse} from "next/server";
import {createPublicSupabaseClient} from "@/lib/supabase/server";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type LikeAction = "like" | "unlike";

interface LikeRequestBody {
    action?: unknown;
}

export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> },
) {
    const {id} = await context.params;
    const photoId = id?.trim();

    if (!photoId) {
        return NextResponse.json(
            {ok: false, message: "Invalid photograph identifier."},
            {status: 400},
        );
    }

    let body: LikeRequestBody;
    try {
        body = (await request.json()) as LikeRequestBody;
    } catch {
        return NextResponse.json(
            {ok: false, message: "Invalid request payload."},
            {status: 400},
        );
    }

    const action: LikeAction | null =
        body?.action === "like" || body?.action === "unlike" ? body.action : null;

    if (!action) {
        return NextResponse.json(
            {ok: false, message: "Action must be 'like' or 'unlike'."},
            {status: 400},
        );
    }

    const supabase = createPublicSupabaseClient();

    if (!supabase) {
        return NextResponse.json(
            {ok: true, likesCount: null},
            {status: 200},
        );
    }

    if (!UUID_PATTERN.test(photoId)) {
        return NextResponse.json(
            {ok: false, message: "Photograph not found."},
            {status: 404},
        );
    }

    const delta = action === "like" ? 1 : -1;
    const {data, error} = await supabase.rpc("toggle_photo_like", {
        p_photo_id: photoId,
        p_delta: delta,
    });

    if (error) {
        console.error("[photos/like] Failed to toggle photo like:", error.message);
        return NextResponse.json(
            {
                ok: false,
                message: "Could not update like right now. Please try again.",
            },
            {status: 500},
        );
    }

    if (data === null || typeof data !== "number") {
        return NextResponse.json(
            {ok: false, message: "Photograph not found."},
            {status: 404},
        );
    }

    revalidatePath("/photography");
    revalidatePath(`/photography/${photoId}`);
    revalidatePath("/admin/photography");

    return NextResponse.json(
        {ok: true, likesCount: data},
        {status: 200},
    );
}
