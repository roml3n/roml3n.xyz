import React from "react";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { splitWords } from "@/app/components/reveal/splitWords";

/*
 * A numbered part of a longer case study: a large serif title (a word or two
 * picked out in the accent colour) with its number at the far end of a
 * fading rule, the story under it, then its images.
 *
 * As it scrolls in, the title comes into focus word by word, the rule draws
 * in behind it and the number fades in at its end.
 */

/** The picked-out words of a CaseSection title. */
export const Accent = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[#58AEC6]">{children}</span>
);

const CaseSection = ({
  number,
  title,
  children,
  media,
  className = "",
}: {
  number: string;
  /** Wrap the second line in <span className="md:block">: from tablet up the
   *  title is always these two lines, with the type scaling to fit. */
  title: React.ReactNode;
  children: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}) => (
  <section className={`flex flex-col gap-8 ${className}`}>
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex items-start gap-2">
        <Reveal
          as="h2"
          kind="words"
          index={0}
          className="min-w-0 flex-1 font-season text-[2rem] leading-[1.23] text-fullgrey md:flex-none md:whitespace-nowrap md:text-[clamp(2rem,4.2vw,3rem)]"
        >
          {splitWords(title)}
        </Reveal>
        <div aria-hidden className="flex items-center gap-8 opacity-70 md:flex-1">
          <Reveal
            as="span"
            kind="rule"
            className="hidden h-px flex-1 bg-gradient-to-r from-[#C5D0E2]/0 to-darkgrey md:block"
          />
          <Reveal
            as="span"
            kind="fade"
            index={7}
            className="font-season text-[2rem] leading-[1.23] text-darkgrey md:text-[clamp(2rem,4.2vw,3rem)]"
          >
            {number}
          </Reveal>
        </div>
      </div>
      <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
        <RevealEach>{children}</RevealEach>
      </div>
    </div>
    {media}
  </section>
);

export default CaseSection;
