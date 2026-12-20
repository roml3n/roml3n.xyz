#!/usr/bin/env node
// Brings new photos into the photos page from a folder of originals.
//
//   node scripts/import-photos.mjs "/path/to/new photos"
//
// Name each file "Location [Note].jpg"; both parts are optional, and a
// date after the note ("… [Note] Jun 19 2025.jpg") is used when the file
// has none of its own. Each photo is:
//
// - turned upright (the iPhone's rotate flag is baked in),
// - centre-cropped to exactly 4:5 (portrait) or 5:4 (landscape),
// - resized to at most 2048px on the long edge and saved as an optimized
//   progressive JPEG named photo_N.jpg after the last one,
// - stripped of all metadata except the camera EXIF the cards show
//   (camera, lens, aperture, shutter, focal length, capture time). GPS is
//   never copied, so the page doesn't publish where a photo was taken.
//
// It prints the entries to add to sourcePhotos in app/data/photos.ts, then
// run `npm run generate:photo-meta`. sharp comes with Next.

import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import exifr from "exifr";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PHOTOS_DIR = path.join(__dirname, "..", "public", "images", "(photosPage)");
const MAX_EDGE = 2048;
const MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";

/** "Place, City, KE [Note] Jun 19 2025.jpg" → its parts. */
function parseName(file) {
  const stem = file.replace(/\.[^.]+$/, "");
  // A name with no [note] is all location.
  const match = stem.includes("[")
    ? stem.match(/^([^[]*?)\s*\[(.*)\]\s*([^[\]]*)$/)
    : [stem, stem, undefined, ""];
  const location = match[1].trim() || undefined;
  const note = match[2]?.trim() || undefined;
  const dated = match[3].match(new RegExp(`^(${MONTHS})\\w*\\s+(\\d{1,2}),?\\s+(\\d{4})$`, "i"));
  const date = dated ? `${dated[1]} ${Number(dated[2])}, ${dated[3]}` : undefined;
  return { location, note, date };
}

/** A number as an EXIF rational string. */
function rational(n, denominator = 100) {
  return `${Math.round(n * denominator)}/${denominator}`;
}

function exposure(seconds) {
  return seconds < 1 ? `1/${Math.round(1 / seconds)}` : rational(seconds, 10);
}

/** Only the tags the cards read, written fresh: nothing else survives. */
export function cameraExif(raw) {
  if (!raw?.Model) return null;
  const ifd0 = { Make: raw.Make, Model: raw.Model };
  const exif = {};
  if (raw.FNumber) exif.FNumber = rational(raw.FNumber, 10);
  if (raw.ExposureTime) exif.ExposureTime = exposure(raw.ExposureTime);
  if (raw.FocalLength) exif.FocalLength = rational(raw.FocalLength);
  if (raw.FocalLengthIn35mmFormat) exif.FocalLengthIn35mmFilm = String(raw.FocalLengthIn35mmFormat);
  if (raw.LensModel) exif.LensModel = raw.LensModel;
  if (raw.DateTimeOriginal) exif.DateTimeOriginal = raw.DateTimeOriginal;
  if (raw.OffsetTimeOriginal) exif.OffsetTimeOriginal = raw.OffsetTimeOriginal;
  for (const tags of [ifd0, exif]) {
    for (const key of Object.keys(tags)) if (tags[key] == null) delete tags[key];
  }
  return { IFD0: ifd0, IFD2: exif };
}

async function main() {
  const from = process.argv[2];
  if (!from) {
    console.error('Usage: node scripts/import-photos.mjs "/path/to/folder"');
    process.exit(1);
  }

  const existing = (await readdir(PHOTOS_DIR))
    .map((file) => Number(file.match(/^photo_(\d+)\.jpg$/)?.[1]))
    .filter(Number.isFinite);
  let next = Math.max(0, ...existing) + 1;

  const files = (await readdir(from)).filter((file) => /\.(jpe?g|png|heic|webp)$/i.test(file)).sort();
  const parsed = files.map((file) => ({ file, ...parseName(file) }));
  // "Note 2" next to "Note" is a second shot, not part of the note.
  const notes = new Set(parsed.map((p) => p.note));
  for (const p of parsed) {
    const base = p.note?.replace(/\s+\d+$/, "");
    if (base && base !== p.note && notes.has(base)) p.note = base;
  }

  const entries = [];
  for (const { file, location, note, date } of parsed) {
    const bytes = await readFile(path.join(from, file));
    // Raw strings, so capture times stay as the camera wrote them.
    const raw = await exifr.parse(bytes, { reviveValues: false, gps: false }).catch(() => null);
    const upright = sharp(bytes).rotate();
    const { width, height } = await upright.clone().toBuffer({ resolveWithObject: true }).then((r) => r.info);

    const landscape = width > height;
    // Whole units of 4×5 (or 5×4) pixels, so the ratio is exact.
    const [unitW, unitH] = landscape ? [5, 4] : [4, 5];
    const unit = Math.floor(
      Math.min(width / unitW, height / unitH, MAX_EDGE / Math.max(unitW, unitH)),
    );
    const outW = unit * unitW;
    const outH = unit * unitH;

    const name = `photo_${next}.jpg`;
    let pipeline = upright.resize(outW, outH, { fit: "cover", position: "centre" });
    const exif = cameraExif(raw);
    if (exif) pipeline = pipeline.withExif(exif);
    const info = await pipeline
      .jpeg({ quality: 80, mozjpeg: true, progressive: true })
      .toFile(path.join(PHOTOS_DIR, name));

    console.error(
      `${name}  ${landscape ? "landscape" : "portrait "} ${info.width}×${info.height}  ${Math.round(info.size / 1024)} KB  ${exif ? raw.Model : "no camera EXIF"}  ← ${file}`,
    );

    const meta = {};
    if (location) meta.location = location;
    if (note) meta.note = note;
    if (date) meta.date = date;
    entries.push({ id: `photo-${next}`, imageSrc: `/images/(photosPage)/${name}`, ...(Object.keys(meta).length ? { meta } : {}) });
    next += 1;
  }

  console.log(JSON.stringify(entries, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((error) => {
  console.error(error);
  process.exit(1);
});
