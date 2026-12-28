import React from "react";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { splitWords } from "@/app/components/reveal/splitWords";
import LiquidTitle from "./LiquidTitle";

/*
 * A part of a case study told in two columns: the title on the left (350 of
 * 1080, as in the spec), the story under a fading rule on the right.
 *
 * From tablet up the title sticks below the header while its story scrolls
 * past, and leaves with the end of the row. `media` sits below the row, so
 * wide images never pass under a stuck title. On phones it is one column and
 * nothing sticks.
 */

/** The highlighted words of a CaseSplitSection title. */
export const Mark = ({ children }: { children: React.ReactNode }) => (
  <span className="liquid-mark">{children}</span>
);

/** A run of paragraphs, a line apart. */
export const CaseText = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
    <RevealEach>{children}</RevealEach>
  </div>
);

const CaseSplitSection = ({
  title,
  children,
  media,
}: {
  /** Wrap the words to highlight in <Mark>. */
  title: React.ReactNode;
  children: React.ReactNode;
  media?: React.ReactNode;
}) => (
  <section {...sectionAnchor(title)} className="flex scroll-mt-24 flex-col gap-8">
    <div className="grid gap-6 md:grid-cols-[350fr_730fr] md:gap-x-[clamp(1.5rem,2.8vw,2.5rem)]">
      <div className="min-w-0 md:sticky md:top-24 md:self-start">
        <LiquidTitle>{splitWords(title)}</LiquidTitle>
      </div>
      <div className="flex min-w-0 flex-col gap-8 md:gap-12 md:pt-8">
        <Reveal
          as="span"
          aria-hidden
          kind="rule"
          className="hidden h-px w-full bg-gradient-to-r from-darkgrey to-[#C5D0E2]/0 md:block"
        />
        {children}
      </div>
    </div>
    {media}
  </section>
);

export default CaseSplitSection;
