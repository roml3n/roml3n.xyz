import Image from "next/image";
import React from "react";

/*
 * A grid of finished, composed tiles (each image already carries its own
 * backdrop and framing), alternating full-width shots and pairs.
 *
 * It runs a little wider than the text column, 1300 of 1440 as in the spec,
 * so the work gets more room than the words. Pairs stack on phones. Each tile
 * holds a neutral fill until it loads, so lazy tiles never show as a gap.
 */

export type CaseGalleryItem = {
  src: string;
  alt: string;
  width: number;
  height: number;
  span: "full" | "half";
};

const sizesFor = (span: CaseGalleryItem["span"]) =>
  span === "full"
    ? "(min-width: 1440px) 1300px, 90vw"
    : "(min-width: 1440px) 642px, (min-width: 768px) 45vw, 90vw";

const CaseGallery = ({ items }: { items: CaseGalleryItem[] }) => (
  <div className="relative left-1/2 grid w-[90vw] max-w-[1300px] -translate-x-1/2 grid-cols-1 gap-2 md:grid-cols-2 md:gap-4">
    {items.map((item) => (
      <Image
        key={item.src}
        src={item.src}
        alt={item.alt}
        width={item.width}
        height={item.height}
        sizes={sizesFor(item.span)}
        className={`h-auto w-full rounded-xl bg-[#E9E9EB] md:rounded-2xl ${
          item.span === "full" ? "md:col-span-2" : ""
        }`}
      />
    ))}
  </div>
);

export default CaseGallery;
