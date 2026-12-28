import React from "react";
import Reveal, { RevealEach } from "@/app/components/reveal/Reveal";
import ScrollIndicator from "@/app/components/scroll-indicator/ScrollIndicator";
import { sectionAnchor } from "@/app/components/scroll-indicator/sectionAnchor";
import CaseStatusBar, { type CaseStatus } from "./CaseStatusBar";

/*
 * The case study body, closed off by the status bar.
 *
 * coming-soon  the body is a teaser: it blurs and fades out towards the bottom,
 *              and the bar sits over the faded end.
 * end          the body is the full story, and the bar follows it.
 *
 * From tablet up a finished body is narrower than the images in it: text
 * runs at 1120/1300 of the image rows (min(90vw, 1300px)), as in the spec,
 * so every image row sits a little wider than the words around it. A
 * coming-soon teaser has no images, so it keeps the page's full column and
 * lines up with the header and More projects.
 *
 * `media` (e.g. a CaseGallery) follows the text blocks, 48px below them.
 * Longer stories are told in CaseSections or CaseSplitSections instead.
 * `closing` replaces the bar with a story's own ending (which should then
 * hold a CaseStatusBar itself).
 *
 * A finished body always comes with the ScrollIndicator, whether or not the
 * design shows it: pages never add it themselves.
 *
 * Labels and paragraphs come into focus as they scroll in (Reveal).
 */

export const CaseTextBlock = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div {...sectionAnchor(label)} className="flex scroll-mt-24 flex-col gap-1">
    <Reveal
      as="h2"
      className="font-montreal text-[1.375rem] font-medium leading-[26px] text-fullgrey"
    >
      {label}
    </Reveal>
    <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
      <RevealEach>{children}</RevealEach>
    </div>
  </div>
);

const CaseBody = ({
  status,
  media,
  closing,
  children,
}: {
  status: CaseStatus;
  media?: React.ReactNode;
  closing?: React.ReactNode;
  children: React.ReactNode;
}) => {
  if (status === "end") {
    return (
      <>
        <div data-sections className="mx-auto flex w-full flex-col gap-16 pt-6 md:max-w-[var(--case-text)] md:pt-16">
          <div className="flex flex-col gap-12">
            <div className="flex flex-col gap-8">{children}</div>
            {media}
          </div>
          {closing ?? (
            <Reveal kind="block">
              <CaseStatusBar status="end" />
            </Reveal>
          )}
        </div>
        <ScrollIndicator />
      </>
    );
  }

  return (
    <div className="relative isolate w-full pt-6 pb-36 md:pt-16 md:pb-12">
      {/* The teaser blurs block by block and fades out towards the bottom.
          Both act on the text itself rather than a layer over it, so the page
          grain stays crisp: a backdrop blur would smooth the grain into a
          visible box. Only the first block is meant to be read. */}
      <div
        className="flex flex-col gap-8 select-none [mask-image:linear-gradient(to_bottom,black_20%,transparent_92%)] [&>*:nth-child(2)]:blur-[2.5px] [&>*:nth-child(n+3)]:blur-[5px]"
      >
        {children}
      </div>

      <CaseStatusBar
        status="coming-soon"
        className="absolute inset-x-0 bottom-6 z-20 md:bottom-4"
      />
    </div>
  );
};

export default CaseBody;
