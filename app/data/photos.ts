import photoExifData from "./photoExif.generated.json";

export interface PhotoMeta {
  camera?: string;
  focalLength?: string;
  location?: string;
  aperture?: string;
  date?: string;
  shutter?: string;
  note?: string;
  signature?: string;
}

/** Photos are 4:5 or 5:4; the print's photo window takes the same shape. */
export type PhotoOrientation = "portrait" | "landscape";

interface SourcePhoto {
  alt?: string;
  id: string;
  imageSrc: string;
  meta?: PhotoMeta;
  /** Read from the file's pixel size; set here only to override it. */
  orientation?: PhotoOrientation;
}

interface GeneratedPhoto {
  orientation: PhotoOrientation;
  meta: PhotoMeta;
}

// Camera model, aperture, shutter speed, focal length, and capture date
// come from each photo's real EXIF data — see photoExif.generated.json,
// rebuilt automatically before `npm run dev` / `npm run build` (or on
// demand via `npm run generate:photo-meta`). EXIF has no location or
// caption fields (and these photos carry no GPS data), so `location`,
// `note`, and `signature` — and any EXIF field that reads wrong — are
// set by hand here and win over the generated data. Example:
//
// { id: "photo-3", imageSrc: "/images/(photosPage)/photo_3.jpg",
//   meta: { location: "Naivasha, Kenya", note: "...", signature: "R." } },
const sourcePhotos: readonly SourcePhoto[] = [
  { id: "photo-1", imageSrc: "/images/(photosPage)/photo_1.jpg" },
  { id: "photo-2",
    imageSrc: "/images/(photosPage)/photo_2.jpg" },
  { id: "photo-3",
    imageSrc: "/images/(photosPage)/photo_3.jpg" },
  { id: "photo-4",
    imageSrc: "/images/(photosPage)/photo_4.jpg" },
  { id: "photo-5",
    imageSrc: "/images/(photosPage)/photo_5.jpg" },
  { id: "photo-6",
    imageSrc: "/images/(photosPage)/photo_6.jpg" },
  { id: "photo-7",
    imageSrc: "/images/(photosPage)/photo_7.jpg" },
    { id: "photo-8",
    imageSrc: "/images/(photosPage)/photo_8.jpg" },
  { id: "photo-9",
    imageSrc: "/images/(photosPage)/photo_9.jpg" },
  { id: "photo-10",
    imageSrc: "/images/(photosPage)/photo_10.jpg" },
  { id: "photo-11",
    imageSrc: "/images/(photosPage)/photo_11.jpg" },
  { id: "photo-12",
    imageSrc: "/images/(photosPage)/photo_12.jpg" },
  { id: "photo-13",
    imageSrc: "/images/(photosPage)/photo_13.jpg" },
  { id: "photo-14",
    imageSrc: "/images/(photosPage)/photo_14.jpg" },
  { id: "photo-15",
    imageSrc: "/images/(photosPage)/photo_15.jpg" },
  { id: "photo-16",
    imageSrc: "/images/(photosPage)/photo_16.jpg" },
  { id: "photo-17",
    imageSrc: "/images/(photosPage)/photo_17.jpg" },
  {
    id: "photo-18",
    imageSrc: "/images/(photosPage)/photo_18.jpg",
    meta: {
      location: "Al-Husnain Motors, Nairobi, KE",
      note: "A beautiful 2021 BMW M3 Competition (G80) in Isle of Man Green",
    },
  },
  {
    id: "photo-19",
    imageSrc: "/images/(photosPage)/photo_19.jpg",
    meta: {
      location: "Al-Husnain Motors, Nairobi, KE",
      note: "A beautiful 2021 BMW M3 Competition (G80) in Isle of Man Green",
    },
  },
  {
    id: "photo-20",
    imageSrc: "/images/(photosPage)/photo_20.jpg",
    meta: {
      location: "Google Office, Nairobi, KE",
      note: "At Google's Hack the Future 2025 hackathon with the Pawa team. Me, Austin, Higi, Dan, and Marcus (left to right)",
      date: "Jun 19, 2025",
    },
  },
  {
    id: "photo-21",
    imageSrc: "/images/(photosPage)/photo_21.jpg",
    meta: {
      location: "Hurlingham, Nairobi, KE",
      note: "Summer rain",
    },
  },
  {
    id: "photo-22",
    imageSrc: "/images/(photosPage)/photo_22.jpg",
    meta: {
      location: "Juja, Nairobi, KE",
      note: "Celebrating a childhood friend's wedding",
    },
  },
  {
    id: "photo-23",
    imageSrc: "/images/(photosPage)/photo_23.jpg",
    meta: {
      location: "Kasarani Indoor Arena, Nairobi, KE",
      note: "Catching a Nairobi City Thunder game",
    },
  },
  {
    id: "photo-24",
    imageSrc: "/images/(photosPage)/photo_24.jpg",
    meta: {
      camera: "Sony A7 (IV)",
      location: "Nairobi, KE",
      note: "A stroll around Kilimani with the boys",
    },
  },
  {
    id: "photo-25",
    imageSrc: "/images/(photosPage)/photo_25.jpg",
    meta: {
      location: "Voi Hills, Voi, KE",
      note: "Some peaks from the coast",
    },
  },
  {
    id: "photo-26",
    imageSrc: "/images/(photosPage)/photo_26.jpg",
    meta: {
      note: "Apollo wondering why Chelsea FC keeps getting beaten. Chelsea 1 - Hull City 2",
    },
  },
  {
    id: "photo-27",
    imageSrc: "/images/(photosPage)/photo_27.jpg",
    meta: {
      note: "Architecture of Nairobi",
    },
  },
  {
    id: "photo-28",
    imageSrc: "/images/(photosPage)/photo_28.jpg",
    meta: {
      note: "My cat, Apollo, practicing his meowdelling skills. Like father, like son.",
    },
  },
];

const generatedByFilename = photoExifData as Record<string, GeneratedPhoto>;

function filenameFromSrc(imageSrc: string): string {
  return imageSrc.split("/").pop() ?? imageSrc;
}

const resolvedSourcePhotos: readonly SourcePhoto[] = sourcePhotos.map(
  (photo) => {
    const generated = generatedByFilename[filenameFromSrc(photo.imageSrc)];
    const meta = { ...generated?.meta, ...photo.meta };
    const orientation =
      photo.orientation ?? generated?.orientation ?? "portrait";

    return Object.keys(meta).length > 0
      ? { ...photo, meta, orientation }
      : { ...photo, orientation };
  },
);

// The globe's sphere grid wants enough cards to fill every lat/long
// slot, so each real photo is repeated a few times to pad it out.
// This is purely a display-density trick — it must never affect the
// real photo count shown elsewhere on the site.
const MIN_GLOBE_CARDS = 70;

const PHOTO_REPEAT_COUNT = Math.max(
  1,
  Math.ceil(MIN_GLOBE_CARDS / resolvedSourcePhotos.length),
);

export const PHOTO_COUNT = resolvedSourcePhotos.length;

export const photos = Array.from(
  { length: PHOTO_REPEAT_COUNT },
  (_, copyIndex) =>
    resolvedSourcePhotos.map((photo) => ({
      ...photo,
      id: `${photo.id}-copy-${copyIndex + 1}`,
    })),
).flat().slice(0, MIN_GLOBE_CARDS);
