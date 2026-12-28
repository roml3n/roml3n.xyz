import React from "react";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { splitWords } from "@/app/components/reveal/splitWords";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import { caseTitleClass } from "./CaseSection";
import { ScreenBox, type ScreenBoxData } from "./ScreenShowcase";

/*
 * A story beside its picture, across the width of the image rows. Sizes are in
 * the spec's pixels (a row is 1300 wide) and scale with it. Below 1024px the
 * story stacks on top of the picture.
 *
 * `inset` pulls the words in from the outer edge: 90 lines them up with the
 * text column.
 */

const ROW = 1300;

const CaseMediaRow = ({
  title,
  section = false,
  box,
  imageSide = "right",
  imageWidth = 736,
  gap = 32,
  inset = 90,
  children,
}: {
  title?: string;
  /** The row is a part of the story in its own right: a large title, listed
   *  by the ScrollIndicator. Otherwise the title is a small one. */
  section?: boolean;
  box: ScreenBoxData;
  imageSide?: "left" | "right";
  imageWidth?: number;
  gap?: number;
  inset?: number;
  children: React.ReactNode;
}) => {
  const textWidth = ROW - imageWidth - gap;
  const Tag = section ? "section" : "div";
  const imageLeft = imageSide === "left";

  return (
    <Tag
      {...(section && title ? sectionAnchor(title) : {})}
      className="relative left-1/2 grid w-[90vw] max-w-[1300px] -translate-x-1/2 scroll-mt-24 grid-cols-1 items-center gap-6 lg:grid-cols-[var(--cols)] lg:gap-x-[var(--gap)]"
      style={
        {
          "--cols": imageLeft ? `${imageWidth}fr ${textWidth}fr` : `${textWidth}fr ${imageWidth}fr`,
          "--gap": `calc(var(--case-image) * ${gap / ROW})`,
          "--inset": `calc(var(--case-image) * ${inset / ROW})`,
        } as React.CSSProperties
      }
    >
      <div
        className={`flex min-w-0 flex-col gap-4 ${
          imageLeft ? "lg:order-2 lg:pr-[var(--inset)]" : "lg:pl-[var(--inset)]"
        }`}
      >
        {title ? (
          section ? (
            <Reveal as="h2" kind="words" index={0} className={`text-fullgrey ${caseTitleClass}`}>
              {splitWords(title)}
            </Reveal>
          ) : (
            <Reveal as="h3" className="font-season text-2xl leading-[1.22] text-fullgrey">
              {title}
            </Reveal>
          )
        ) : null}
        <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
          <RevealEach>{children}</RevealEach>
        </div>
      </div>
      <Reveal kind="image">
        <ScreenBox box={box} />
      </Reveal>
    </Tag>
  );
};

export default CaseMediaRow;
