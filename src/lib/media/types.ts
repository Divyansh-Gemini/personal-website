export interface ExtractedPhotoMetadata {
  location: string | null;
  captureDate: string | null;
  camera: string | null;
  lens: string | null;
  focalLength: string | null;
  aperture: string | null;
  shutterSpeed: string | null;
  iso: string | null;
}

export const PHOTO_METADATA_FIELDS: ReadonlyArray<keyof ExtractedPhotoMetadata> = [
  "location",
  "captureDate",
  "camera",
  "lens",
  "focalLength",
  "aperture",
  "shutterSpeed",
  "iso",
];
