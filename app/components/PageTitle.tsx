import React from "react";

/*
 * The big title that opens a top-level page (Work, Notes), as in the Notes
 * design: Season Mix at 64px on desktop. An optional count sits beside it,
 * muted.
 *
 * Pages that open with one start 128px from the top on desktop (96px on
 * phones); see PAGE_START.
 */

export const PAGE_START = "mt-24 md:mt-32";

const PageTitle = ({ children, count }: { children: React.ReactNode; count?: string }) => (
  <h1 className="font-season text-[2.5rem] font-normal leading-[1.2] text-fullgrey md:text-5xl lg:text-[4rem] lg:leading-[79px]">
    {children}
    {count ? <span className="ml-3 opacity-40">[{count}]</span> : null}
  </h1>
);

export default PageTitle;
