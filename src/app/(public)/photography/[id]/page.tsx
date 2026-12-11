import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {PhotoDetailView} from "@/components/portfolio/photo-detail-view";
import {
    getSiteSettings,
    getVisiblePhotoById,
    getVisiblePhotos,
} from "@/lib/data/portfolio";

export const revalidate = 60;

export async function generateStaticParams() {
    const photos = await getVisiblePhotos();
    return photos.map((photo) => ({id: photo.id}));
}

export async function generateMetadata(
    props: PageProps<"/photography/[id]">,
): Promise<Metadata> {
    const {id} = await props.params;
    const [photo, settings] = await Promise.all([
        getVisiblePhotoById(id),
        getSiteSettings(),
    ]);

    if (!photo) {
        return {
            title: "Photograph not found",
        };
    }

    const description =
        photo.description ||
        [photo.location, photo.camera].filter(Boolean).join(" · ") ||
        `Photograph by ${settings.name}`;

    return {
        title: photo.title,
        description,
        alternates: {
            canonical: `/photography/${photo.id}`,
        },
        openGraph: {
            title: `${photo.title} | ${settings.name}`,
            description,
            images: [
                {
                    url: photo.imageUrl,
                    width: photo.width,
                    height: photo.height,
                    alt: photo.title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: `${photo.title} | ${settings.name}`,
            description,
            images: [
                {
                    url: photo.imageUrl,
                    width: photo.width,
                    height: photo.height,
                    alt: photo.title,
                },
            ],
        },
    };
}

export default async function PhotoDetailPage(
    props: PageProps<"/photography/[id]">,
) {
    const {id} = await props.params;
    const [photo, visiblePhotos, settings] = await Promise.all([
        getVisiblePhotoById(id),
        getVisiblePhotos(),
        getSiteSettings(),
    ]);

    if (!photo) {
        notFound();
    }

    return (
        <PhotoDetailView
            key={photo.id}
            initialPhoto={photo}
            photos={visiblePhotos}
            siteName={settings.name}
        />
    );
}
