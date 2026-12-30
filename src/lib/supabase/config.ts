export const PORTFOLIO_MEDIA_BUCKET = "portfolio-media";
export const UPLOAD_STAGING_BUCKET = "portfolio-uploads-tmp";

export function getSupabaseUrl(): string | null {
    const value = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    return value ? value : null;
}

export function getSupabaseAnonKey(): string | null {
    const value =
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    return value ? value : null;
}

export function isSupabaseConfigured(): boolean {
    return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function requireSupabasePublicConfig(): {
    url: string;
    anonKey: string;
} {
    const url = getSupabaseUrl();
    const anonKey = getSupabaseAnonKey();

    if (!url || !anonKey) {
        throw new Error(
            "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
        );
    }

    return {url, anonKey};
}
