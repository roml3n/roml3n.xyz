import React from "react";
import TransitionLink from "./transitions/TransitionLink";

/*
 * Pill button, two variants and two sizes.
 * - primary: solid brand blue, white label, a soft inner bevel, trailing arrow.
 * - secondary: clear glass, hairline border, dark label, a pressed-in bottom.
 * - glass: frosted, for coloured backgrounds.
 * `ghost` is kept as an alias of secondary for older call sites.
 */

const base =
  "group/button relative inline-flex w-fit items-center justify-center gap-[5px] rounded-full " +
  "font-montreal font-medium leading-[1.25] tracking-[-0.006em] [font-feature-settings:'calt'_0,'liga'_0] " +
  "transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainblue/40 focus-visible:ring-offset-2";

const variants = {
  primary:
    "bg-mainblue !text-fullwhite " +
    "shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_2px_6px_rgba(255,255,255,0.1),inset_0_-12px_20px_rgba(0,0,0,0.13),inset_0_-2px_2px_rgba(255,255,255,0.1)] " +
    "[@media(hover:hover)]:hover:bg-[#1414FF]",
  secondary:
    // Clear glass: no fill, just a light blur of what's behind, so the
    // bevel shadows do all the shaping.
    "bg-transparent backdrop-blur-[6px] !text-fullgrey border border-solid border-[rgba(34,34,34,0.08)] " +
    "shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_-3px_3px_#FFFFFF,inset_0_-6px_14px_rgba(0,0,0,0.08)] " +
    "[@media(hover:hover)]:hover:bg-white/30",
  // Frosted pill for coloured backgrounds (the 404 sky): a whisper of white,
  // a lit bottom edge and a deep blue inner shade.
  glass:
    "bg-white/10 backdrop-blur-[6px] !text-fullwhite border-[0.5px] border-solid border-[#22222214] " +
    "shadow-[0_9px_8px_0_#0000000a,inset_0_-1px_4px_0_#ffffff4d,inset_0_-11px_14px_0_#0000a659] " +
    "[@media(hover:hover)]:hover:bg-white/20",
};

const sizes = {
  // Label sizes as the site always had them; padding from the spec.
  lg: "px-4 py-3 text-base sm:text-lg md:text-xl lg:text-2xl",
  md: "px-3 py-2 text-sm sm:text-base md:text-lg lg:text-xl",
};

const Button = ({
  url = "#",
  label = "Button",
  className = "",
  newTab = false,
  variant = "primary",
  size = "lg",
}) => {
  const look = variants[variant === "ghost" ? "secondary" : variant] || variants.primary;

  return (
    <TransitionLink
      href={url}
      target={newTab ? "_blank" : "_self"}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={`${base} ${look} ${sizes[size] || sizes.lg} ${className}`}
    >
      {label}
      {look === variants.primary && (
        // Trailing icon slot from the spec (20px); the arrow leans forward on hover.
        <span className="flex h-5 w-5 items-center justify-center sm:h-6 sm:w-6" aria-hidden>
          <svg
            className="h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-150 ease-out [@media(hover:hover)]:group-hover/button:translate-x-0.5"
            viewBox="0 0 10 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M9.7002 4.88574L5.3457 9.2666H4.01855L7.90918 5.36328H0.00976562V4.4082H7.91016L4.03223 0.504883H5.35938L9.7002 4.88574Z"
              fill="currentColor"
            />
          </svg>
        </span>
      )}
    </TransitionLink>
  );
};

export default Button;
