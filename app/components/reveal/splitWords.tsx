import React from "react";

/*
 * Splits the text in a title into word spans for a word-by-word reveal
 * (Reveal kind="words", or the case study hero). It walks into elements, so
 * picked-out words (<Accent>) and forced line breaks (<span className=
 * "md:block">) keep working. The spaces stay as plain text, so lines wrap
 * exactly as before. Each word gets its place in the title as --wi.
 *
 * No "use client": server components can call it too.
 */

type Counter = { i: number };

const split = (node: React.ReactNode, counter: Counter): React.ReactNode =>
  React.Children.map(node, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      return String(child)
        .split(/(\s+)/)
        .map((part, k) => {
          if (!part) return null;
          if (/^\s+$/.test(part)) return part;
          return (
            <span
              key={k}
              className="reveal-word"
              style={{ "--wi": counter.i++ } as React.CSSProperties}
            >
              {part}
            </span>
          );
        });
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.props.children != null) {
      return React.cloneElement(child, undefined, split(child.props.children, counter));
    }
    return child;
  });

export const splitWords = (node: React.ReactNode) => split(node, { i: 0 });
