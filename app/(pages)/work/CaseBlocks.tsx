/**
 * Small, reusable blocks for the narrative case study format.
 * Format: docs/case-studies/01-format-and-plan.md
 */
import React from "react";
import Image from "next/image";

const SIZES = "(min-width: 1600px) 1280px, (min-width: 768px) 80vw, 90vw";

/** Section title with a small eyebrow (e.g. "Decision 1") above a sentence headline. */
export const CaseTitle = ({ eyebrow, children }: { eyebrow: string; children: React.ReactNode }) => (
  <>
    <span className="block h6 uppercase tracking-wide !text-mainblue mb-2">{eyebrow}</span>
    {children}
  </>
);

/** Image with a "Label · what to notice" caption. */
export const CaseFigure = ({
  src,
  alt,
  label,
  caption,
  width = 1920,
  height = 1080,
  rounded = false,
}: {
  src: string;
  alt: string;
  label?: string;
  caption: React.ReactNode;
  width?: number;
  height?: number;
  rounded?: boolean;
}) => (
  <figure className="mt-4 flex flex-col gap-2 w-full">
    <Image
      sizes={SIZES}
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={`w-full h-auto ${rounded ? "rounded-2xl" : ""}`}
    />
    <figcaption className="h5 text-center italic opacity-70">
      {label ? <span className="not-italic font-medium">{label} · </span> : null}
      {caption}
    </figcaption>
  </figure>
);

/** Big-number payoff, styled like the intro result cards. */
export const MetricRow = ({ items }: { items: { value: string; label: string }[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
    {items.map((m) => (
      <div key={m.label} className="rounded-3xl bg-almostwhite p-6 flex flex-col gap-2">
        <span className="font-season text-5xl md:text-6xl leading-none text-mainblue">{m.value}</span>
        <span className="h5 !font-normal">{m.label}</span>
      </div>
    ))}
  </div>
);

/** 2–3 lessons, each a sentence headline plus a short paragraph. */
export const Lessons = ({ items }: { items: { title: string; body: React.ReactNode }[] }) => (
  <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
    {items.map((l, i) => (
      <li key={l.title} className="rounded-3xl border border-midgrey p-6 flex flex-col gap-3">
        <span className="font-season text-3xl leading-none text-mainblue">
          {String(i + 1).padStart(2, "0")}
        </span>
        <h4 className="h4 !text-fullgrey">{l.title}</h4>
        <p className="h5 !font-normal">{l.body}</p>
      </li>
    ))}
  </ol>
);
