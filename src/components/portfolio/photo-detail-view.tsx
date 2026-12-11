import Link from "next/link";
import {
    ApertureIcon,
    ArrowLeftIcon,
    CalendarBlankIcon,
    CameraIcon,
    EyeIcon,
    GaugeIcon,
    MapPinIcon,
    SlidersHorizontalIcon,
    TimerIcon,
} from "@phosphor-icons/react/ssr";
import type {Icon} from "@phosphor-icons/react";
import {Container} from "@/components/ui/container";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {formatCaptureDate} from "@/lib/formatters";
import type {Photo} from "@/types/portfolio";

interface PhotoDetailViewProps {
    photo: Photo;
}

interface MetadataEntry {
    label: string;
    value: string;
    icon: Icon;
}

export function PhotoDetailView({photo}: PhotoDetailViewProps) {
    const rawMetadata: Array<MetadataEntry | null> = [
        photo.location
            ? {label: "Location", value: photo.location, icon: MapPinIcon}
            : null,
        photo.captureDate
            ? {
                label: "Captured",
                value: formatCaptureDate(photo.captureDate),
                icon: CalendarBlankIcon,
            }
            : null,
        photo.camera
            ? {label: "Camera", value: photo.camera, icon: CameraIcon}
            : null,
        photo.lens
            ? {label: "Lens", value: photo.lens, icon: EyeIcon}
            : null,
        photo.focalLength
            ? {
                label: "Focal length",
                value: photo.focalLength,
                icon: SlidersHorizontalIcon,
            }
            : null,
        photo.aperture
            ? {label: "Aperture", value: photo.aperture, icon: ApertureIcon}
            : null,
        photo.shutterSpeed
            ? {label: "Shutter speed", value: photo.shutterSpeed, icon: TimerIcon}
            : null,
        photo.iso
            ? {label: "ISO", value: photo.iso, icon: GaugeIcon}
            : null,
    ];

    const metadataEntries = rawMetadata.filter(
        (entry): entry is MetadataEntry => entry !== null,
    );

    return (
        <article className="py-10 sm:py-14">
            <Container>
                <div className="mb-8">
                    <Link
                        href="/photography"
                        className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                        <ArrowLeftIcon
                            size={14}
                            weight="bold"
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover:-translate-x-0.5"
                        />
                        <span>Back to photography</span>
                    </Link>
                </div>

                {/* Large photograph frame */}
                <div
                    className="relative h-[52vh] w-full overflow-hidden rounded-[var(--radius-2xl)] border border-border-default bg-surface-photo-band shadow-[var(--shadow-md)] sm:h-[64vh] lg:h-[70vh]">
                    <ShimmerImage
                        src={photo.imageUrl}
                        alt={photo.title}
                        fill
                        priority
                        quality={95}
                        sizes="(max-width: 1024px) 94vw, 960px"
                        shimmerTone="dark"
                        className="object-contain p-3 sm:p-6"
                    />
                </div>

                {/* Title, description & optional EXIF metadata */}
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                    <div>
                        <h1 className="font-photography text-3xl font-normal italic text-ink-primary sm:text-4xl">
                            {photo.title}
                        </h1>

                        {photo.description && (
                            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                                {photo.description}
                            </p>
                        )}
                    </div>

                    {metadataEntries.length > 0 && (
                        <aside
                            aria-label="Photograph metadata"
                            className="rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated p-5"
                        >
                            <h2 className="mb-4 text-xs font-semibold tracking-wider text-ink-muted uppercase">
                                Details &amp; EXIF
                            </h2>

                            <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
                                {metadataEntries.map((entry) => {
                                    const Icon = entry.icon;
                                    return (
                                        <div key={entry.label} className="min-w-0">
                                            <dt className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                                                <Icon
                                                    size={13}
                                                    weight="regular"
                                                    aria-hidden={true}
                                                    className="shrink-0"
                                                />
                                                <span className="truncate">{entry.label}</span>
                                            </dt>
                                            <dd className="mt-1 truncate text-xs font-medium text-ink-primary">
                                                {entry.value}
                                            </dd>
                                        </div>
                                    );
                                })}
                            </dl>
                        </aside>
                    )}
                </div>
            </Container>
        </article>
    );
}
