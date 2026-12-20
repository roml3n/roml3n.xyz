"use client";

import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import React, { useCallback, useState } from "react";
import {
  cursorCompanyProps,
  cursorLabelProps,
} from "@/app/components/cursor/cursorProps";

import { useMouseInput } from "@/app/components/cursor/useMouseInput";
import CompanyMark from "@/app/components/CompanyMark";
import WorkCardCoverFill, {
  isInteractiveFillSrc,
} from "@/app/components/WorkCardCoverFill";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "08.2024" reads as "Aug 2024" on the card. */
const formatDate = (date: string) => {
  const [month, year] = date.split(".");
  const name = MONTHS[Number(month) - 1];
  return name && year ? `${name} ${year}` : date;
};

// Half of <main> from md up (capped at 1280px), full width below.
const COVER_SIZES = "(min-width: 1600px) 640px, (min-width: 768px) 40vw, 90vw";

const WorkCard = ({
  title,
  company,
  date,
  coverImage,
  coverFill,
  className = "",
  preload = false,
}: {
  title: string;
  company: string;
  date: string;
  coverImage: string;
  coverFill?: string;
  className?: string;
  /** First card above the fold: load its images early, at high priority. */
  preload?: boolean;
}) => {
  const hasInteractiveFill = Boolean(
    coverFill && isInteractiveFillSrc(coverFill),
  );
  const [fillActive, setFillActive] = useState(false);
  const usingMouse = useMouseInput();
  const reduceMotion = useReducedMotion() === true;
  // Hover playback needs a mouse in use right now, and motion allowed.
  const canInteract = usingMouse && !reduceMotion;

  const handlePointerEnter = useCallback(() => {
    if (hasInteractiveFill && canInteract) setFillActive(true);
  }, [canInteract, hasInteractiveFill]);

  const handlePointerLeave = useCallback(() => {
    if (hasInteractiveFill) setFillActive(false);
  }, [hasInteractiveFill]);

  return (
    <div
      {...cursorLabelProps("view case study")}
      onPointerEnter={hasInteractiveFill ? handlePointerEnter : undefined}
      onPointerLeave={hasInteractiveFill ? handlePointerLeave : undefined}
      className={`group relative flex flex-col gap-4 col-span-4 md:col-span-4 lg:col-span-6 row-span-1 ${className}`}
    >
      <span
        aria-hidden={true}
        className="work-card-hover pointer-events-none absolute -inset-2 -z-10 rounded-2xl opacity-0 scale-95 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100"
      />
      <div className="flex flex-col gap-2 px-2">
        <h4 className="h4 text-fullgrey w-full !leading-[1.2]">{title}</h4>
        <div className="flex w-full items-center justify-between gap-4 font-montreal text-base font-medium leading-[19px] text-darkgrey">
          <span className="flex min-w-0 items-center gap-2">
            <CompanyMark company={company} />
            <span className="truncate opacity-60" {...cursorCompanyProps(company)}>
              {company}
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap opacity-60">{formatDate(date)}</span>
        </div>
      </div>
      <div className="relative isolate w-full aspect-[16/10] overflow-hidden rounded-xl bg-midgrey">
        {coverFill ? (
          <WorkCardCoverFill
            coverFill={coverFill}
            isActive={fillActive}
            canInteract={canInteract}
            preload={preload}
            sizes={COVER_SIZES}
          />
        ) : null}
        <Image
          src={coverImage}
          height={1080}
          width={675}
          sizes={COVER_SIZES}
          preload={preload}
          fetchPriority={preload ? "high" : undefined}
          alt="screenshot of project"
          className="relative z-[1] size-full object-contain"
        />
      </div>
    </div>
  );
};

export default WorkCard;
