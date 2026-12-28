import React from "react";
import { externalLinkProps } from "./externalLink";

/** A link inside running text: blue and underlined, off-site in a new tab. */
const TextLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a
    href={href}
    {...externalLinkProps(href)}
    className="text-mainblue underline decoration-from-font underline-offset-[0.15em] transition-opacity duration-200 ease-out hover:opacity-70"
  >
    {children}
  </a>
);

export default TextLink;
