import React from "react";
import TransitionLink from "./transitions/TransitionLink";

/*
 * Pill button, two variants and two sizes.
 * - primary: solid brand blue, white label, a soft inner bevel.
 * - secondary: white, hairline border, dark label, a pressed-in bottom.
 * `ghost` is kept as an alias of secondary for older call sites.
 */

const base =
  "group/button relative inline-flex w-fit items-center justify-center gap-[5px] rounded-full " +
  "font-montreal font-medium text-[14px] leading-[18px] tracking-[-0.006em] [font-feature-settings:'calt'_0,'liga'_0] " +
  "transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainblue/40 focus-visible:ring-offset-2";

const variants = {
  primary:
    "bg-mainblue !text-fullwhite " +
    "shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_2px_6px_rgba(255,255,255,0.1),inset_0_-12px_20px_rgba(0,0,0,0.13),inset_0_-2px_2px_rgba(255,255,255,0.1)] " +
    "[@media(hover:hover)]:hover:bg-[#1414FF]",
  secondary:
    "bg-fullwhite !text-fullgrey border border-solid border-[rgba(34,34,34,0.08)] " +
    "shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_-3px_3px_#FFFFFF,inset_0_-6px_14px_rgba(0,0,0,0.08)] " +
    "[@media(hover:hover)]:hover:bg-almostwhite",
};

const sizes = {
  lg: "h-[42px] px-4 py-3",
  md: "h-[34px] px-3 py-2",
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
    </TransitionLink>
  );
};

export default Button;
