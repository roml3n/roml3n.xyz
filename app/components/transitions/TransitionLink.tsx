"use client";

import Link from "next/link";
import React from "react";
import type { LinkProps } from "next/link";
import type { UrlObject } from "url";

type TransitionLinkProps = Omit<React.ComponentProps<typeof Link>, "href"> & {
  href: string | UrlObject;
  transition?: "auto" | "major" | "minor" | "none";
} & LinkProps;

const OWN_HOSTS = ["roml3n.xyz", "www.roml3n.xyz"];

/** Off-site web links (another domain). mailto: and tel: stay as they are. */
const isExternal = (href: string | UrlObject) => {
  if (typeof href !== "string") return false;
  if (!/^(https?:)?\/\//i.test(href)) return false;
  try {
    return !OWN_HOSTS.includes(new URL(href, "https://roml3n.xyz").hostname);
  } catch {
    return false;
  }
};

const TransitionLink = ({
  transition: _transition,
  ...props
}: TransitionLinkProps) => {
  // Every link off the site opens in a new tab, unless a caller says otherwise.
  if (isExternal(props.href) && props.target === undefined) {
    return <Link {...props} target="_blank" rel={props.rel ?? "noopener noreferrer"} />;
  }
  return <Link {...props} />;
};

export default TransitionLink;
