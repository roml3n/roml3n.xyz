#!/usr/bin/env node
// Reads real camera EXIF (camera model, aperture, shutter speed, focal
// length, capture date) out of the photos page images and writes it to
// app/data/photoExif.generated.json, keyed by filename, along with each
// photo's orientation (portrait or landscape, from its pixel size), which
// sets the shape of its print. photos.ts merges the EXIF in as a base
// layer under any manual `meta` set on a sourcePhoto, so
// location/note/signature (not present in EXIF) stay hand-authored.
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

// "iPhone 13 Pro" reads fine alone; "MI 9" needs its maker: "Xiaomi MI 9".
function formatCamera(exif) {
  const model = exif.Model?.trim();
  const make = exif.Make?.trim();
  if (!model) return undefined;
  if (!make || /^apple$/i.test(make) || model.toLowerCase().startsWith(make.toLowerCase())) {
    return model;
  }
  return `${make[0].toUpperCase()}${make.slice(1).toLowerCase()} ${model}`;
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

/** Pixel size from a JPEG's frame header, or a PNG's IHDR. */
function imageSize(bytes) {
  if (bytes[0] === 0x89 && bytes.toString("ascii", 1, 4) === "PNG") {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }

  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }

    const marker = bytes[i + 1];
    // Fill bytes and markers with no length.
    if (marker === 0xff || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += marker === 0xff ? 1 : 2;
      continue;
    }

    // Start of frame (any kind but DHT, JPG and DAC, which share the range).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
    }

    i += 2 + bytes.readUInt16BE(i + 2);
  }

  return null;
}

// EXIF orientations 5–8 are turned a quarter, so the stored width is the
// shown height.
function isQuarterTurned(exif) {
  return typeof exif?.Orientation === "string"
    ? /90|270/.test(exif.Orientation)
    : exif?.Orientation >= 5;
}

async function main() {
  const files = (await readdir(PHOTOS_DIR)).filter((file) =>
    /\.(jpe?g|png|heic)$/i.test(file),
  );

  const result = {};

  for (const file of files.sort()) {
    // Read the bytes ourselves: exifr's own file reading breaks on newer
    // Node versions, and the error was swallowed, leaving every photo bare.
    const bytes = await readFile(path.join(PHOTOS_DIR, file));
    const exif = await exifr.parse(bytes).catch((error) => {
      console.warn(`No EXIF read from ${file}: ${error.message}`);
      return null;
    });

    const size = imageSize(bytes);
    if (!size) {
      console.warn(`Couldn't read the size of ${file}; treating it as portrait.`);
    }
    const [width, height] =
      size && isQuarterTurned(exif)
        ? [size.height, size.width]
        : [size?.width ?? 3, size?.height ?? 4];

    const entry = {
      orientation: width > height ? "landscape" : "portrait",
      meta: {},
    };
    result[file] = entry;

    if (!exif) {
      continue;
    }

    const meta = {
      camera: formatCamera(exif),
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

    entry.meta = meta;
  }

  await writeFile(OUTPUT_PATH, `${JSON.stringify(result, null, 2)}\n`);

  console.log(
    `Wrote EXIF metadata for ${
      Object.values(result).filter((entry) => Object.keys(entry.meta).length > 0).length
    }/${files.length} photos to ${path.relative(process.cwd(), OUTPUT_PATH)}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
