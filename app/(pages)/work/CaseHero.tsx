import Image from "next/image";
import React from "react";
import { cursorCompanyProps } from "@/app/components/cursor/cursorProps";

/*
 * Full-bleed case study hero: a coloured band that runs under the floating
 * header, with the title, a company chip and a product shot cropped by the
 * bottom edge.
 *
 * It breaks out of <main>'s column to the full viewport width, then lines its
 * own content back up with the column so the title sits under the logo.
 */

type CaseHeroProps = {
  title: string;
  /** Company name in the chip. Hovering it shows the cursor's company images. */
  company: string;
  /** Small square mark shown before the company name. */
  companyMark?: React.ReactNode;
  /** Muted text after the company name, e.g. "from March 2023". */
  period: string;
  /** Any CSS background for the band. */
  background: string;
  /** A transparent product shot, already cropped at the bottom (the Figma
   *  frame export). It runs wider than the column and the band clips it at
   *  the screen edges; on phones it is wider still, so the devices read larger. */
  media: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
};

const CaseHero = ({
  title,
  company,
  companyMark,
  period,
  background,
  media,
}: CaseHeroProps) => {
  return (
    <section
      className="relative ml-[calc(50%-50vw)] w-screen overflow-hidden"
      style={{ background }}
    >
      <div className="mx-auto flex w-[90%] max-w-7xl flex-col items-center gap-[35px] pt-24 md:w-[80%] md:pt-32">
        <div className="flex w-full flex-col gap-6">
          <h1 className="font-season text-4xl font-normal leading-[1.2] text-almostwhite md:text-5xl md:leading-none lg:text-[3.5rem]">
            {title}
          </h1>

          <div className="flex w-fit items-center gap-4 rounded-xl bg-[rgba(34,34,34,0.1)] py-1 pl-1 pr-2 font-montreal text-lg font-medium leading-[22px] text-fullwhite">
            <span className="flex items-center gap-1.5">
              {companyMark}
              <span className="underline underline-offset-2" {...cursorCompanyProps(company)}>
                {company}
              </span>
            </span>
            <span className="opacity-60">{period}</span>
          </div>
        </div>

        {/* 1290 of 1120 on desktop, 439 of 335 on phones, as in the spec. */}
        <div className="w-full">
          <Image
            src={media.src}
            alt={media.alt}
            width={media.width}
            height={media.height}
            preload
            fetchPriority="high"
            sizes="(min-width: 1600px) 1470px, (min-width: 768px) 92vw, 118vw"
            className="relative left-1/2 block w-[131%] max-w-none -translate-x-1/2 drop-shadow-[0_32px_177px_rgba(0,0,0,0.05)] md:w-[115%]"
          />
        </div>
      </div>
    </section>
  );
};

export default CaseHero;
