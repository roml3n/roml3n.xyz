import React from "react";
import CaseStatusBar, { type CaseStatus } from "./CaseStatusBar";

/*
 * The case study body, closed off by the status bar.
 *
 * coming-soon  the body is a teaser: it blurs and fades out towards the bottom,
 *              and the bar sits over the faded end.
 * end          the body is the full story, and the bar follows it.
 *
 * `media` (e.g. a CaseGallery) follows the text blocks, 48px below them.
 */

export const CaseTextBlock = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <h2 className="font-montreal text-[1.375rem] font-medium leading-[26px] text-fullgrey">
      {label}
    </h2>
    <div className="flex flex-col gap-[1lh] font-montreal text-lg leading-[22px] text-darkgrey">
      {children}
    </div>
  </div>
);

const CaseBody = ({
  status,
  media,
  children,
}: {
  status: CaseStatus;
  media?: React.ReactNode;
  children: React.ReactNode;
}) => {
  if (status === "end") {
    return (
      <div className="flex w-full flex-col gap-16 pt-6 md:pt-16">
        <div className="flex flex-col gap-12">
          <div className="flex flex-col gap-8">{children}</div>
          {media}
        </div>
        <CaseStatusBar status="end" />
      </div>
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
