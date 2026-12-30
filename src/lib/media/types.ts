export interface ExtractedPhotoMetadata {
    location: string | null;
    captureDate: string | null;
    captureTime: string | null;
    camera: string | null;
    lens: string | null;
    focalLength: string | null;
    aperture: string | null;
    shutterSpeed: string | null;
    iso: string | null;
}

export type EditablePhotoMetadataField = Exclude<
    keyof ExtractedPhotoMetadata,
    "captureTime"
>;

export const PHOTO_METADATA_FIELDS: ReadonlyArray<EditablePhotoMetadataField> = [
    "location",
    "captureDate",
    "camera",
    "lens",
    "focalLength",
    "aperture",
    "shutterSpeed",
    "iso",
];
