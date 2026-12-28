import React from "react";

/*
 * Marks a section so the ScrollIndicator can list it and link to it. Spread
 * sectionAnchor(title) onto the section: it gets an id made from its title,
 * and the title itself for the indicator to show. The case study sections
 * (CaseSection, CaseSplitSection, CaseTextBlock, CaseMediaRow with `section`)
 * already do. A dark band without a title of its own only needs
 * data-section-tone="dark".
 *
 * No "use client": server components call it.
 */

/** The plain text of a title, whatever it is wrapped in. */
const textOf = (node: React.ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
};

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const sectionAnchor = (
  title: React.ReactNode,
  /** "dark" for sections on a dark band, so the indicator turns white. */
  tone: "light" | "dark" = "light",
) => {
  const text = textOf(title).replace(/\s+/g, " ").trim();
  return { id: slug(text), "data-section": text, "data-section-tone": tone };
};
