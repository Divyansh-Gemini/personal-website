import type {Metadata} from "next";
import {JetBrains_Mono, Kalam} from "next/font/google";
import {ThemeProvider} from "@/components/theme/theme-provider";
import {getSiteSettings} from "@/lib/data/portfolio";
import {DEFAULT_THEME, THEME_INIT_SCRIPT} from "@/lib/theme";
import "@/styles/globals.css";

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-jetbrains-mono",
    display: "swap",
});

const kalam = Kalam({
    subsets: ["latin"],
    weight: ["300", "400", "700"],
    variable: "--font-kalam",
    display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
    const settings = await getSiteSettings();
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    return {
        metadataBase: new URL(baseUrl),
        title: {
            default: `${settings.name} — ${settings.professionalTitle}`,
            template: `%s | ${settings.name}`,
        },
        description: settings.siteDescription,
        alternates: {
            canonical: "/",
        },
        openGraph: {
            type: "website",
            locale: "en_US",
            siteName: settings.name,
            title: `${settings.name} — ${settings.professionalTitle}`,
            description: settings.siteDescription,
        },
        twitter: {
            card: "summary_large_image",
            title: `${settings.name} — ${settings.professionalTitle}`,
            description: settings.siteDescription,
        },
    };
}

export default function RootLayout({children}: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            data-theme={DEFAULT_THEME}
            data-scroll-behavior="smooth"
            suppressHydrationWarning
            className={`${jetbrainsMono.variable} ${kalam.variable} h-full antialiased`}
        >
        <head>
            <script
                dangerouslySetInnerHTML={{
                    __html: THEME_INIT_SCRIPT,
                }}
            />
        </head>
        <body className="flex min-h-full flex-col bg-surface-page text-ink-primary">
        <ThemeProvider>{children}</ThemeProvider>
        </body>
        </html>
    );
}
