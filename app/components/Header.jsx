"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";

// Mobile menu motion. The panel grows like an iOS sheet; items cascade in
// after it starts moving. Closing is quicker than opening.
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
// Pill row (48px) plus the panel's 4px rim above and below it.
const MOBILE_ROW_H = 56;
const ITEM_DELAY_MS = 70;
const ITEM_STAGGER_MS = 40;

const formatCount = (value) => {
  if (typeof value !== "number") return undefined;
  return String(value).padStart(2, "0");
};

const desktopItems = [
  { id: "work", label: "Work", href: "/work" },
  { id: "notes", label: "Notes", href: "/notes" },
  { id: "photos", label: "Photos", href: "/photos" },
  { id: "about", label: "About", href: "/about" },
];

const Header = ({ menuCounts }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  const mobileItems = useMemo(
    () => [
      {
        label: "Home",
        href: "/",
        color: { light: "#9d9dff", dark: "#370b8f" },
      },
      {
        label: "About",
        href: "/about",
        color: { light: "#ff5c01", dark: "#6e1626" },
      },
      {
        label: "Work",
        href: "/work",
        meta: formatCount(menuCounts?.work),
        color: { light: "#ffcd04", dark: "#755606" },
      },
      {
        label: "Writing",
        href: "/notes",
        meta: formatCount(menuCounts?.writing),
        color: { light: "#85af25", dark: "#253504" },
      },
      {
        label: "Photos",
        href: "/photos",
        meta: formatCount(menuCounts?.photos),
        color: { light: "#9debff", dark: "#0b758f" },
      },
    ],
    [menuCounts],
  );

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Lock page scroll while the menu is open. Set on <html>, which owns the
  // viewport's scrolling; sideways overflow is clipped in globals.css.
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    root.style.overflowY = "hidden";
    return () => {
      root.style.overflowY = "";
    };
  }, [menuOpen]);

  const handleNavClick = (event, href) => {
    setMenuOpen(false);
    if (!href.startsWith("/#") || pathname !== "/") return;

    event.preventDefault();
    const target = document.getElementById(href.slice(2));
    window.history.replaceState(null, "", href);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isDesktopActive = (id) => {
    if (id === "notes") return pathname.startsWith("/notes");
    if (id === "photos") return pathname.startsWith("/photos");
    if (id === "about") return pathname.startsWith("/about");
    // Only the index: a case study is its own place, so nothing is highlighted.
    if (id === "work") return pathname === "/work";
    return false;
  };

  return (
    <header className="pointer-events-none fixed top-4 left-1/2 z-[9999] w-[min(calc(100%-2rem),calc(90%+12px))] md:w-[min(calc(100%-2rem),calc(80%+12px),calc(80rem+12px))] -translate-x-1/2">
      <div className="pointer-events-auto hidden items-center justify-between md:flex">
        <Logo />
        <nav
          aria-label="Primary"
          className="flex h-12 items-center gap-8 overflow-hidden rounded-full bg-[rgba(255,255,255,0.88)] px-7 backdrop-blur-[16px]"
        >
          {desktopItems.map((item) => {
            const active = isDesktopActive(item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => handleNavClick(event, item.href)}
                className={`relative flex h-12 items-center gap-2 font-montreal text-lg font-medium ${
                  active ? "text-mainblue" : "text-darkgrey hover:text-fullgrey"
                }`}
              >
                {active ? (
                  <span className="size-2 shrink-0 rounded-[8px] bg-mainblue" />
                ) : null}
                {item.label}
                {active ? <ActiveGlow /> : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div
        className={`relative w-full md:hidden ${
          menuOpen ? "pointer-events-auto" : ""
        }`}
      >
        {/*
          The frosted panel is a sibling of the pills, not their parent: a
          backdrop-filter on an ancestor would stop the pills' own blur from
          reaching the page. It reveals downward from the header row.
        */}
        <div
          aria-hidden="true"
          className="absolute -inset-1 rounded-[28px] bg-[rgba(250,250,250,0.82)] backdrop-blur-[20px]"
          style={{
            clipPath:
              menuOpen || reduceMotion
                ? "inset(0px 0px 0px 0px round 28px)"
                : `inset(0px 0px calc(100% - ${MOBILE_ROW_H}px) 0px round 28px)`,
            opacity: menuOpen ? 1 : 0,
            // The fill lands fast so the growth reads as one solid sheet.
            transition: menuOpen
              ? `clip-path 380ms ${EASE_DRAWER}, opacity 160ms ${EASE_OUT}`
              : `clip-path 240ms ${EASE_OUT}, opacity 240ms ${EASE_OUT}`,
          }}
        />

        <div className="pointer-events-auto relative flex items-center justify-between">
          <Logo />
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="relative flex h-12 w-[72px] items-center justify-center rounded-full bg-[rgba(146,146,146,0.1)] backdrop-blur-[12px] transition-transform duration-150 ease-out active:scale-[0.97]"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <span
              className={`menu-bar absolute h-[1.5px] w-6 rounded-full bg-mainblue transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.77,0,0.175,1)] ${
                menuOpen ? "translate-y-0 rotate-45" : "-translate-y-1 rotate-0"
              }`}
              aria-hidden="true"
            />
            <span
              className={`menu-bar absolute h-[1.5px] w-6 rounded-full bg-mainblue transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.77,0,0.175,1)] ${
                menuOpen ? "translate-y-0 -rotate-45" : "translate-y-1 rotate-0"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Always mounted so the panel has its full height to reveal into;
            inert and see-through while closed. */}
        <nav
          aria-label="Primary"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className="relative flex flex-col gap-5 px-2 pt-8 pb-4"
        >
          {mobileItems.map((item, index) => (
            <Link
              key={item.label}
              href={item.href}
              // Mounted (but invisible) while closed, so viewport prefetch
              // would fetch every route on page load. Prefetch on open instead.
              prefetch={menuOpen ? null : false}
              onClick={(event) => handleNavClick(event, item.href)}
              className="flex items-center gap-2.5 font-montreal text-[36px] font-medium leading-none text-fullgrey"
              style={{
                opacity: menuOpen ? 1 : 0,
                transform:
                  menuOpen || reduceMotion ? "translateY(0)" : "translateY(-8px)",
                transitionDelay: menuOpen
                  ? `${ITEM_DELAY_MS + index * ITEM_STAGGER_MS}ms`
                  : "0ms",
                transitionDuration: menuOpen ? "280ms" : "120ms",
                transitionProperty: "opacity, transform",
                transitionTimingFunction: EASE_OUT,
              }}
            >
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: item.color.light }}
              >
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: item.color.dark }}
                />
              </span>
              <span>{item.label}</span>
              {item.meta ? (
                <span className="font-normal text-xl tracking-[0.2px] text-darkgrey opacity-60">
                  [ {item.meta} ]
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
};

const Logo = () => {
  return (
    <Link
      href="/"
      aria-label="roml3n home"
      className="flex items-center justify-center rounded-full bg-white px-6 py-3"
    >
      <img
        alt=""
        src="/images/menu/roml3n-wordmark.svg"
        width={73}
        height={24}
        className="h-[24.004px] w-[73.048px] max-w-none"
      />
    </Link>
  );
};

const ActiveGlow = () => {
  return (
    <>
      <img
        alt=""
        src="/images/menu/nav-glow-gold.svg"
        width={107}
        height={44}
        className="pointer-events-none absolute left-1/2 top-[-18px] h-[43.648px] w-[107.254px] max-w-none -translate-x-1/2"
      />
      <img
        alt=""
        src="/images/menu/nav-glow-blue.svg"
        width={107}
        height={44}
        className="pointer-events-none absolute bottom-[-18px] left-1/2 h-[44.148px] w-[107.254px] max-w-none -translate-x-1/2"
      />
    </>
  );
};

export default Header;
