import React from "react";
import Link from "next/link";
import { externalLinkProps } from "./externalLink";

/*
 * Pill button from the design system.
 *
 * variant  primary   - brand blue, white label, white arrow chip, bevelled
 *          secondary - soft grey, grey label, blue arrow chip, bevelled
 *          flat      - soft grey with a hairline border, no arrow, no bevel
 *          glass     - frosted, for coloured backgrounds (the 404 sky)
 * size     lg | sm   ("md" is kept as an alias of sm for older call sites)
 * arrow    show the trailing arrow chip (primary and secondary only)
 * label    button text
 */

const base =
  "group/button relative isolate inline-flex w-fit shrink-0 items-center justify-center rounded-full " +
  "whitespace-nowrap font-montreal font-medium leading-normal tracking-[-0.006em] [font-feature-settings:'calt'_0,'liga'_0,'ss01'] " +
  "transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainblue/40 focus-visible:ring-offset-2";

const variants = {
  primary: {
    shell: "bg-mainblue !text-fullwhite [@media(hover:hover)]:hover:bg-[#1414FF]",
    bevel:
      "shadow-[inset_0_-1px_6px_0_#ffffff4f,inset_0_10px_14px_0_#ffffff14,inset_1px_2px_13px_0_#ffffff40,inset_-2px_-14px_36px_0_#00000059]",
    chip: "bg-fullwhite text-fullgrey",
  },
  secondary: {
    shell:
      "bg-[#EDEDED] !text-fullgrey border border-solid border-midgrey [@media(hover:hover)]:hover:bg-[#E6E6E6]",
    bevel:
      "shadow-[inset_0_-8px_14px_0_#0000cc26,inset_0_-1px_8px_0_#ffffffe6,inset_1px_2px_13px_0_#ffffff40,inset_-2px_-14px_36px_0_#0000003d]",
    chip: "bg-mainblue text-fullwhite",
  },
  flat: {
    shell:
      "bg-[#EDEDED] !text-fullgrey border border-solid border-midgrey [@media(hover:hover)]:hover:bg-[#E6E6E6]",
    bevel: null,
    chip: null,
  },
  glass: {
    shell:
      "bg-white/10 backdrop-blur-[6px] !text-fullwhite border-[0.5px] border-solid border-[#22222214] " +
      "shadow-[0_9px_8px_0_#0000000a,inset_0_-1px_4px_0_#ffffff4d,inset_0_-11px_14px_0_#0000a659] " +
      "[@media(hover:hover)]:hover:bg-white/20",
    bevel: null,
    chip: null,
  },
};

// 16px labels at both sizes, as in the spec. Padding is from the spec; the
// arrow side is tighter so the chip sits evenly in the pill's end cap.
const sizes = {
  // Large from tablet up; on phones it drops to the small spacing.
  lg: {
    text: "text-base",
    plain: "px-3 py-2 md:px-4 md:py-3",
    withArrow: "gap-3 pl-3 pr-2 py-2 md:gap-4 md:pl-4 md:pr-3 md:py-3",
  },
  sm: {
    text: "text-base",
    plain: "px-3 py-2",
    withArrow: "gap-3 pl-3 pr-2 py-2",
  },
};

const Arrow = () => (
  <svg
    className="h-3 w-3 transition-transform duration-150 ease-out [@media(hover:hover)]:group-hover/button:translate-x-0.5"
    viewBox="0 0 10 10"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M9.7002 4.88574L5.3457 9.2666H4.01855L7.90918 5.36328H0.00976562V4.4082H7.91016L4.03223 0.504883H5.35938L9.7002 4.88574Z"
      fill="currentColor"
    />
  </svg>
);

const Button = ({
  url = "#",
  label = "Button",
  arrow = true,
  className = "",
  newTab = false,
  variant = "primary",
  size = "lg",
}) => {
  const look = variants[variant === "ghost" ? "secondary" : variant] || variants.primary;
  const scale = sizes[size === "md" ? "sm" : size] || sizes.lg;
  const showArrow = arrow && Boolean(look.chip);

  return (
    <Link
      href={url}
      // Off-site links open in a new tab; newTab forces it for any link.
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : externalLinkProps(url))}
      className={`${base} ${look.shell} ${scale.text} ${showArrow ? scale.withArrow : scale.plain} ${className}`}
    >
      {label}
      {showArrow && (
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${look.chip}`}
          aria-hidden
        >
          <Arrow />
        </span>
      )}
      {look.bevel && (
        // Bevel sits over the fill and the chip, like the spec's overlay.
        <span
          className={`pointer-events-none absolute inset-0 rounded-[inherit] ${look.bevel}`}
          aria-hidden
        />
      )}
    </Link>
  );
};

export default Button;
