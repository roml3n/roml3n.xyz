#!/usr/bin/env node
// Reads real camera EXIF (camera model, aperture, shutter speed, focal
// length, capture date) out of the photos page images and writes it to
// app/data/photoExif.generated.json, keyed by filename. photos.ts merges
// this in as a base layer under any manual `meta` set on a sourcePhoto,
// so location/note/signature (not present in EXIF) stay hand-authored.
//
// Runs automatically before `npm run dev` and `npm run build`. To run it
// on demand: `npm run generate:photo-meta`.

import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import exifr from "exifr";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PHOTOS_DIR = path.join(
  __dirname,
  "..",
  "public",
  "images",
  "(photosPage)",
);
const OUTPUT_PATH = path.join(
  __dirname,
  "..",
  "app",
  "data",
  "photoExif.generated.json",
);

function formatAperture(fNumber) {
  return typeof fNumber === "number" ? `f/${fNumber}` : undefined;
}

function formatShutter(exposureTime) {
  if (typeof exposureTime !== "number" || exposureTime <= 0) {
    return undefined;
  }

  return exposureTime >= 1
    ? `${exposureTime}s`
    : `1/${Math.round(1 / exposureTime)}`;
}

function formatFocalLength(exif) {
  const mm = exif.FocalLengthIn35mmFormat ?? exif.FocalLength;

  return typeof mm === "number" ? `${Math.round(mm)}mm` : undefined;
}

/** "+03:00" -> 180. */
function offsetMinutes(offset) {
  const match = typeof offset === "string" && offset.match(/^([+-])(\d{2}):?(\d{2})$/);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -minutes : minutes;
}

// The day the photo was taken where it was taken: shift the capture
// instant by the photo's own UTC offset, then read it in UTC, so the date
// doesn't move with the build machine's time zone.
function formatDate(exif) {
  const date = exif.DateTimeOriginal ?? exif.CreateDate;

  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return undefined;
  }

  const offset = offsetMinutes(exif.OffsetTimeOriginal ?? exif.OffsetTime);
  const local = new Date(date.getTime() + offset * 60_000);

  return local.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function main() {
  const files = (await readdir(PHOTOS_DIR)).filter((file) =>
    /\.(jpe?g|png|heic)$/i.test(file),
  );

  const result = {};

  for (const file of files.sort()) {
    // Read the bytes ourselves: exifr's own file reading breaks on newer
    // Node versions, and the error was swallowed, leaving every photo bare.
    const exif = await readFile(path.join(PHOTOS_DIR, file))
      .then((bytes) => exifr.parse(bytes))
      .catch((error) => {
        console.warn(`No EXIF read from ${file}: ${error.message}`);
        return null;
      });

    if (!exif) {
      continue;
    }

    const meta = {
      camera: exif.Model,
      aperture: formatAperture(exif.FNumber),
      shutter: formatShutter(exif.ExposureTime),
      focalLength: formatFocalLength(exif),
      date: formatDate(exif),
    };

    for (const key of Object.keys(meta)) {
      if (meta[key] === undefined) {
        delete meta[key];
      }
    }

    if (Object.keys(meta).length > 0) {
      result[file] = meta;
    }
  }

  await writeFile(OUTPUT_PATH, `${JSON.stringify(result, null, 2)}\n`);

  console.log(
    `Wrote EXIF metadata for ${Object.keys(result).length}/${files.length} photos to ${path.relative(process.cwd(), OUTPUT_PATH)}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
