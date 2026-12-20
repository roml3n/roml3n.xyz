import Image from "next/image";
import React from "react";
import Reveal from "@/app/components/reveal/Reveal";

/*
 * Case study images: full-width shots, and runs of half-width shots laid out
 * as a two-column masonry, so each image keeps its own height and the gaps
 * stay even whatever the aspect ratios.
 *
 * It runs a little wider than the text column, 1300 of 1440 as in the spec,
 * so the work gets more room than the words. On phones everything stacks in
 * the original order. Each image holds a neutral fill until it loads, so lazy
 * tiles never show as a gap.
 *
 * Each image is unmasked from the bottom as it scrolls in while the picture
 * settles from a slight zoom; tiles that enter together cascade.
 */

export type CaseGalleryItem = {
  src: string;
  alt: string;
  width: number;
  height: number;
  span: "full" | "half";
};

const Tile = ({ item, order }: { item: CaseGalleryItem; order?: number }) => (
  <Reveal
    kind="image"
    style={order === undefined ? undefined : { order }}
    className="overflow-hidden rounded-xl bg-[#E9E9EB] md:rounded-2xl"
  >
    <Image
      src={item.src}
      alt={item.alt}
      width={item.width}
      height={item.height}
      sizes={
        item.span === "full"
          ? "(min-width: 1440px) 1300px, 90vw"
          : "(min-width: 1440px) 642px, (min-width: 768px) 45vw, 90vw"
      }
      className="reveal-pic block h-auto w-full"
    />
  </Reveal>
);

// Each image goes to whichever column is shorter so far (by aspect ratio),
// so the two columns end close to level.
const balance = (items: CaseGalleryItem[]) => {
  const columns: { item: CaseGalleryItem; index: number }[][] = [[], []];
  const heights = [0, 0];
  items.forEach((item, index) => {
    const col = heights[0] <= heights[1] ? 0 : 1;
    columns[col].push({ item, index });
    heights[col] += item.height / item.width;
  });
  return columns;
};

// On phones the columns dissolve (display: contents) and `order` puts the
// images back in their original sequence.
const Masonry = ({ items }: { items: CaseGalleryItem[] }) => (
  <div className="flex flex-col gap-2 md:flex-row md:items-start md:gap-4">
    {balance(items).map((column, c) => (
      <div key={c} className="contents md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-4">
        {column.map(({ item, index }) => (
          <Tile key={item.src} item={item} order={index} />
        ))}
      </div>
    ))}
  </div>
);

// Consecutive half-width images form one masonry run; full-width ones sit
// between runs.
const groups = (items: CaseGalleryItem[]) =>
  items.reduce<CaseGalleryItem[][]>((acc, item) => {
    const last = acc[acc.length - 1];
    if (item.span === "half" && last?.[0].span === "half") last.push(item);
    else acc.push([item]);
    return acc;
  }, []);

const CaseGallery = ({ items }: { items: CaseGalleryItem[] }) => (
  <div className="relative left-1/2 flex w-[90vw] max-w-[1300px] -translate-x-1/2 flex-col gap-2 md:gap-4">
    {groups(items).map((group) =>
      group[0].span === "full" ? (
        <Tile key={group[0].src} item={group[0]} />
      ) : (
        <Masonry key={group[0].src} items={group} />
      ),
    )}
  </div>
);

export default CaseGallery;
