import Image from "next/image";
import React from "react";
import { splitWords } from "@/app/components/reveal/splitWords";

/*
 * Full-bleed case study hero: a coloured band that runs under the floating
 * header, with the title, a company chip and a product shot cropped by the
 * bottom edge.
 *
 * It breaks out of <main>'s column to the full viewport width, then lines its
 * own content back up with the column so the title sits under the logo.
 *
 * tone     on-dark (light text, e.g. Waya's teal) or on-light (dark text,
 *          e.g. Bigstore's blush)
 * backdrop optional decorative layer behind everything, e.g. a coloured glow
 *
 * On load the title comes into focus word by word, the chip follows and the
 * shot rises into place from the band's bottom edge (CSS keyframes in
 * globals.css, "Scroll reveals"). As the page scrolls, the shot sinks a
 * little slower than the page. The shot is never hidden, only moved, so it
 * still paints first.
 */

type Tone = "on-dark" | "on-light";

const toneClasses: Record<Tone, { title: string; chip: string }> = {
  "on-dark": { title: "text-almostwhite", chip: "text-fullwhite" },
  "on-light": { title: "text-fullgrey", chip: "text-fullgrey" },
};

// How wide the shot runs. Phones always let it run past the margins so the
// devices read larger; from tablet up, bleed matches a frame wider than the
// column (Waya: 1290 of 1120) and column keeps it inside (Bigstore: 1072).
const fitClasses = {
  bleed: {
    img: "w-[131%] md:w-[115%]",
    sizes: "(min-width: 1600px) 1470px, (min-width: 768px) 92vw, 118vw",
  },
  column: {
    img: "w-[131%] md:w-full",
    sizes: "(min-width: 1600px) 1280px, (min-width: 768px) 80vw, 118vw",
  },
};

type CaseHeroProps = {
  /** Wrap a part in <span className="md:block"> to force a line break from tablet up. */
  title: React.ReactNode;
  /** Company name in the chip. Hovering it shows the cursor's company images. */
  company: string;
  /** Small square mark shown before the company name. */
  companyMark?: React.ReactNode;
  /** Muted text after the company name, e.g. "Mar 2023 - Jul 2024". */
  period: string;
  /** Any CSS background for the band. */
  background: string;
  tone?: Tone;
  /** Decorative layer behind the content, clipped by the band. */
  backdrop?: React.ReactNode;
  /** Shown at the far end of the chip's row, e.g. a small "See live" button. */
  action?: React.ReactNode;
  /** A transparent product shot, already cropped at the bottom (the Figma
   *  frame export). It runs wider than the column and the band clips it at
   *  the screen edges; on phones it is wider still, so the devices read larger. */
  media: {
    src: string;
    alt: string;
    width: number;
    height: number;
    fit?: keyof typeof fitClasses;
  };
};

const CaseHero = ({
  title,
  company,
  companyMark,
  period,
  background,
  tone = "on-dark",
  backdrop,
  action,
  media,
}: CaseHeroProps) => {
  const colors = toneClasses[tone];
  const fit = fitClasses[media.fit ?? "bleed"];

  return (
    <section
      className="relative ml-[calc(50%-50vw)] w-screen overflow-hidden"
      style={{ background }}
    >
      {backdrop ? (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {backdrop}
        </div>
      ) : null}

      <div className="relative mx-auto flex w-[90%] max-w-7xl flex-col items-center gap-[35px] pt-24 md:w-[80%] md:pt-32">
        <div className="flex w-full flex-col gap-6">
          <h1
            className={`hero-title font-season text-4xl font-normal leading-[1.2] md:text-5xl md:leading-none lg:text-[3.5rem] ${colors.title}`}
          >
            {splitWords(title)}
          </h1>

          <div className="hero-chip flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div
              className={`flex w-fit items-center gap-4 whitespace-nowrap rounded-xl bg-[rgba(34,34,34,0.1)] py-1 pl-1 pr-2 font-montreal text-lg font-medium leading-[22px] ${colors.chip}`}
            >
              <span className="flex items-center gap-1.5">
                {companyMark}
                <span>{company}</span>
              </span>
              <span className="opacity-60">{period}</span>
            </div>
            {action}
          </div>
        </div>

        <div className="hero-drift w-full">
          <div className="hero-media">
            <Image
              src={media.src}
              alt={media.alt}
              width={media.width}
              height={media.height}
              preload
              fetchPriority="high"
              sizes={fit.sizes}
              className={`relative left-1/2 block max-w-none -translate-x-1/2 drop-shadow-[0_32px_177px_rgba(0,0,0,0.05)] ${fit.img}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default CaseHero;
