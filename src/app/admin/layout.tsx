import type {Metadata} from "next";
import type {ReactNode} from "react";

export const metadata: Metadata = {
    title: {
        default: "Admin Dashboard",
        template: "%s | Admin",
    },
    description: "Protected portfolio administration interface.",
    robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: {
            index: false,
            follow: false,
        },
    },
};

export default function AdminRootLayout({children}: { children: ReactNode }) {
    return <>{children}</>;
}
