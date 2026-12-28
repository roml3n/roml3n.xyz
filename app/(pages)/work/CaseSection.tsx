import Image from "next/image";
import React from "react";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import { splitWords } from "@/app/components/reveal/splitWords";

/*
 * A numbered part of a longer case study: a large serif title (a word or two
 * picked out in the accent colour) with its number at the far end of a
 * fading rule, the story under it, then its images.
 *
 * As it scrolls in, the title comes into focus word by word, the rule draws
 * in behind it and the number fades in at its end.
 *
 * With a `tag` the rule and number share the tag's line, above the title.
 * Every part is listed by the page's ScrollIndicator.
 */

/** The picked-out words of a CaseSection title. */
export const Accent = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[#58AEC6]">{children}</span>
);

/** The large serif title every part of a case study opens with. */
export const caseTitleClass =
  "font-season text-[2rem] leading-[1.23] md:text-[clamp(2rem,4.2vw,3rem)]";

// The fading rule with the part's number at its end.
const Numbered = ({ number }: { number: string }) => (
  <div aria-hidden className="flex items-center gap-8 opacity-70 md:flex-1">
    <Reveal
      as="span"
      kind="rule"
      className="hidden h-px flex-1 bg-gradient-to-r from-[#C5D0E2]/0 to-darkgrey md:block"
    />
    <Reveal as="span" kind="fade" index={7} className={`text-darkgrey ${caseTitleClass}`}>
      {number}
    </Reveal>
  </div>
);

const CaseSection = ({
  number,
  icon,
  tag,
  title,
  children,
  media,
  className = "",
}: {
  /** Leave it out for a plain part: a title with no rule or number. */
  number?: string;
  /** A 48px picture beside the tag; it hangs in the margin on wide screens. */
  icon?: string;
  /** A small label above the title, e.g. the module a part is about. Give it
   *  a `fill` to recolour it. */
  tag?: { label: string; fill?: string };
  /** Wrap the second line in <span className="md:block">: from tablet up the
   *  title is always these two lines, with the type scaling to fit. */
  title: React.ReactNode;
  children?: React.ReactNode;
  media?: React.ReactNode;
  className?: string;
}) => {
  const heading = (
    <Reveal
      as="h2"
      kind="words"
      index={0}
      className={`min-w-0 flex-1 text-fullgrey md:flex-none md:whitespace-nowrap ${caseTitleClass}`}
    >
      {splitWords(title)}
    </Reveal>
  );

  return (
    <section
      {...sectionAnchor(title)}
      className={`flex scroll-mt-24 flex-col gap-8 ${className}`}
    >
      <div className="flex flex-col gap-4 md:gap-6">
        {tag ? (
          <div className="flex flex-col">
            <div className="relative flex items-center justify-between gap-2">
              <Reveal kind="fade" className="flex items-center gap-3">
                {icon ? (
                  <Image
                    src={icon}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="xl:absolute xl:left-[-72px] xl:top-1/2 xl:-translate-y-1/2"
                  />
                ) : null}
                <span
                  className="rounded-lg px-2 py-1 font-montreal text-lg font-medium leading-[22px] text-fullwhite md:translate-y-[3px]"
                  style={{ background: tag.fill ?? "#0101DD" }}
                >
                  {tag.label}
                </span>
              </Reveal>
              {number ? <Numbered number={number} /> : null}
            </div>
            {heading}
          </div>
        ) : (
          <div className="flex items-start gap-2">
            {heading}
            {number ? <Numbered number={number} /> : null}
          </div>
        )}
        {children ? (
          <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
            <RevealEach>{children}</RevealEach>
          </div>
        ) : null}
      </div>
      {media}
    </section>
  );
};

export default CaseSection;
