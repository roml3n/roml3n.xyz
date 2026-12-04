"use client";
/**
 * Shared case study building blocks.
 * Format: docs/case-studies/01-format-and-plan.md
 */
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------------------------------- Hero --------------------------------- */

type Meta = { label: string; value: React.ReactNode };

export const CaseHero = ({
  eyebrow,
  title,
  proof,
  meta,
  liveUrl,
  liveLabel = "See live",
  image,
}: {
  eyebrow: string;
  title: string;
  proof: React.ReactNode;
  meta: Meta[];
  liveUrl?: string;
  liveLabel?: string;
  image: { src: string; alt: string; width: number; height: number };
}) => (
  <header className="w-full flex flex-col gap-6">
    <p className="h6 uppercase tracking-[0.12em] !text-mainblue">{eyebrow}</p>
    <h1 className="h1 max-w-[20ch] md:max-w-[22ch]">{title}</h1>
    <p className="h4 max-w-[48ch]">{proof}</p>

    <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 border-t border-midgrey pt-5 mt-2">
      {meta.map((m) => (
        <div key={m.label} className="flex flex-col gap-1.5">
          <dt className="h6 uppercase tracking-[0.08em] text-darkgrey/80">{m.label}</dt>
          <dd className="text-base md:text-lg font-montreal text-fullgrey leading-snug">{m.value}</dd>
        </div>
      ))}
    </dl>

    {liveUrl && (
      <Link
        href={liveUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group w-fit flex items-center gap-2 rounded-full bg-mainblue px-5 py-2.5 text-fullwhite font-montreal text-base md:text-lg transition-colors hover:bg-[#0a6fb8]"
      >
        {liveLabel}
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
      </Link>
    )}

    <div className="relative w-full mt-6 md:mt-10">
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        priority
        className="w-full h-auto md:scale-[1.15] origin-top"
      />
    </div>
  </header>
);

/* ------------------------------- TL;DR strip ------------------------------ */

export const TLDRStrip = ({
  problem,
  did,
  results,
}: {
  problem: React.ReactNode;
  did: React.ReactNode[];
  results: { value: string; label: string }[];
}) => (
  <section
    aria-label="Summary"
    className="w-full grid grid-cols-1 md:grid-cols-3 gap-px rounded-2xl overflow-hidden border border-midgrey bg-midgrey"
  >
    <div className="bg-fullwhite p-6 flex flex-col gap-3">
      <h2 className="h6 uppercase tracking-[0.08em] !text-mainblue">Problem</h2>
      <p className="text-base md:text-lg font-montreal text-fullgrey leading-snug">{problem}</p>
    </div>
    <div className="bg-fullwhite p-6 flex flex-col gap-3">
      <h2 className="h6 uppercase tracking-[0.08em] !text-mainblue">What I did</h2>
      <ul className="flex flex-col gap-2">
        {did.map((d, i) => (
          <li key={i} className="text-base md:text-lg font-montreal text-fullgrey leading-snug flex gap-2">
            <span aria-hidden className="text-mainblue">→</span>
            <span>{d}</span>
          </li>
        ))}
      </ul>
    </div>
    <div className="bg-fullwhite p-6 flex flex-col gap-4">
      <h2 className="h6 uppercase tracking-[0.08em] !text-mainblue">Result</h2>
      {results.map((r) => (
        <div key={r.label} className="flex flex-col gap-0.5">
          <span className="font-editorial text-4xl text-fullgrey leading-none">{r.value}</span>
          <span className="text-sm md:text-base font-montreal text-darkgrey leading-snug">{r.label}</span>
        </div>
      ))}
    </div>
  </section>
);

/* ------------------------------ Section nav ------------------------------- */

export type NavItem = { id: string; label: string };

export const SectionNav = ({ items }: { items: NavItem[] }) => {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav
      aria-label="Case study sections"
      className="hidden 2xl:flex fixed left-8 top-1/2 -translate-y-1/2 flex-col gap-2 z-20"
    >
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={cx(
            "h6 transition-colors flex items-center gap-2",
            active === item.id ? "!text-mainblue" : "!text-darkgrey/60 hover:!text-fullgrey"
          )}
        >
          <span
            aria-hidden
            className={cx(
              "h-px transition-all",
              active === item.id ? "w-6 bg-mainblue" : "w-3 bg-midgrey"
            )}
          />
          {item.label}
        </a>
      ))}
    </nav>
  );
};

/* -------------------------------- Chapter --------------------------------- */

export const Chapter = ({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) => (
  <section id={id} className="w-full flex flex-col gap-6 scroll-mt-24">
    <div className="w-full max-w-[680px] flex flex-col gap-3">
      <p className="h6 uppercase tracking-[0.12em] !text-mainblue">{eyebrow}</p>
      <h2 className="h2">{title}</h2>
    </div>
    <div className="w-full flex flex-col gap-6">{children}</div>
  </section>
);

/** Body copy in the narrow reading column. Use <strong> for skimmable phrases. */
export const Prose = ({ children }: { children: React.ReactNode }) => (
  <div className="w-full max-w-[680px] flex flex-col gap-4 text-lg md:text-xl font-montreal text-darkgrey leading-[150%] [&_strong]:text-fullgrey [&_strong]:font-medium">
    {children}
  </div>
);

/** Insight / sub-point: sentence headline + short paragraph. */
export const Point = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="w-full max-w-[680px] flex flex-col gap-2 border-l-2 border-mainblue/30 pl-5">
    <h3 className="h3 !text-xl md:!text-[1.375rem]">{title}</h3>
    <p className="text-lg font-montreal text-darkgrey leading-[150%]">{children}</p>
  </div>
);

/* --------------------------------- Figure --------------------------------- */

type Img = { src: string; alt: string; width?: number; height?: number };

const Caption = ({ label, caption }: { label?: string; caption?: React.ReactNode }) =>
  label || caption ? (
    <figcaption className="text-sm md:text-base font-montreal text-darkgrey leading-snug">
      {label && <span className="text-fullgrey font-medium">{label}</span>}
      {label && caption && <span aria-hidden> · </span>}
      {caption}
    </figcaption>
  ) : null;

export const Figure = ({
  image,
  label,
  caption,
  framed = true,
}: {
  image: Img;
  label?: string;
  caption?: React.ReactNode;
  framed?: boolean;
}) => (
  <figure className="w-full flex flex-col gap-3">
    <div className={cx("w-full overflow-hidden rounded-2xl", framed && "border border-midgrey bg-lightgrey")}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width ?? 1920}
        height={image.height ?? 1080}
        className="w-full h-auto"
        sizes="(min-width: 1024px) 1024px, 100vw"
      />
    </div>
    <Caption label={label} caption={caption} />
  </figure>
);

/** Before / after with a segmented toggle. Both images stay in the DOM for crossfade. */
export const BeforeAfter = ({
  before,
  after,
  beforeCaption,
  afterCaption,
}: {
  before: Img;
  after: Img;
  beforeCaption: React.ReactNode;
  afterCaption: React.ReactNode;
}) => {
  const [showAfter, setShowAfter] = useState(true);
  return (
    <figure className="w-full flex flex-col gap-3">
      <div role="tablist" aria-label="Compare before and after" className="flex w-fit rounded-full border border-midgrey bg-lightgrey p-1">
        {(["Before", "After"] as const).map((t) => {
          const selected = (t === "After") === showAfter;
          return (
            <button
              key={t}
              role="tab"
              aria-selected={selected}
              onClick={() => setShowAfter(t === "After")}
              className={cx(
                "px-4 py-1.5 rounded-full text-sm md:text-base font-montreal transition-colors",
                selected ? "bg-fullwhite text-fullgrey shadow-sm" : "text-darkgrey hover:text-fullgrey"
              )}
            >
              {t}
            </button>
          );
        })}
      </div>
      <div className="relative w-full overflow-hidden rounded-2xl border border-midgrey bg-lightgrey grid">
        {[before, after].map((img, i) => (
          <Image
            key={img.src}
            src={img.src}
            alt={img.alt}
            width={img.width ?? 1920}
            height={img.height ?? 1080}
            className={cx(
              "w-full h-auto [grid-area:1/1] transition-opacity duration-300",
              (i === 1) === showAfter ? "opacity-100" : "opacity-0"
            )}
            sizes="(min-width: 1024px) 1024px, 100vw"
          />
        ))}
      </div>
      <Caption label={showAfter ? "After" : "Before"} caption={showAfter ? afterCaption : beforeCaption} />
    </figure>
  );
};

/** Small captioned grid, for galleries. Max ~6 items. */
export const Gallery = ({
  items,
}: {
  items: { image: Img; label: string; caption: React.ReactNode }[];
}) => (
  <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-10">
    {items.map((it) => (
      <Figure key={it.image.src} image={it.image} label={it.label} caption={it.caption} />
    ))}
  </div>
);

/* ----------------------------- Proof & payoff ----------------------------- */

export const MetricRow = ({ items }: { items: { value: string; label: string }[] }) => (
  <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
    {items.map((m) => (
      <div key={m.label} className="rounded-2xl bg-lightgrey p-6 flex flex-col gap-2">
        <span className="font-editorial text-5xl md:text-6xl text-mainblue leading-none">{m.value}</span>
        <span className="text-base md:text-lg font-montreal text-darkgrey leading-snug">{m.label}</span>
      </div>
    ))}
  </div>
);

export const Callout = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <aside className="w-full max-w-[680px] rounded-2xl bg-mainblue/[0.06] border border-mainblue/20 p-6 flex flex-col gap-2">
    <p className="h6 uppercase tracking-[0.08em] !text-mainblue">{title}</p>
    <div className="text-lg font-montreal text-fullgrey leading-[150%]">{children}</div>
  </aside>
);

export const Lessons = ({ items }: { items: { title: string; body: React.ReactNode }[] }) => (
  <ol className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
    {items.map((l, i) => (
      <li key={l.title} className="rounded-2xl border border-midgrey p-6 flex flex-col gap-3">
        <span className="font-editorial text-3xl text-mainblue leading-none">{String(i + 1).padStart(2, "0")}</span>
        <h3 className="h3 !text-xl">{l.title}</h3>
        <p className="text-base md:text-lg font-montreal text-darkgrey leading-[150%]">{l.body}</p>
      </li>
    ))}
  </ol>
);

export const NextProject = ({
  href,
  name,
  description,
}: {
  href: string;
  name: string;
  description: string;
}) => (
  <Link
    href={href}
    className="group w-full rounded-2xl border border-midgrey bg-fullwhite p-6 md:p-8 flex items-center justify-between gap-6 transition-colors hover:border-mainblue"
  >
    <div className="flex flex-col gap-2">
      <p className="h6 uppercase tracking-[0.12em] !text-mainblue">Next case study</p>
      <p className="h2">{name}</p>
      <p className="h5 !leading-snug">{description}</p>
    </div>
    <span aria-hidden className="text-3xl text-fullgrey transition-transform group-hover:translate-x-1">→</span>
  </Link>
);
