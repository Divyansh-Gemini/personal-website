import type {NextConfig} from "next";

const nextConfig: NextConfig = {
    serverExternalPackages: ["exifr"],
    images: {
        formats: ["image/avif", "image/webp"],
        qualities: [75, 85, 95],
        remotePatterns: [
            // Ready for Supabase Storage media URLs once Supabase is configured:
            {
                protocol: "https",
                hostname: "**.supabase.co",
                pathname: "/storage/v1/object/public/**",
            },
        ],
    },
};

export default nextConfig;
