"use client";

import React, { useEffect, useRef } from "react";
import { observeReveal } from "./observer";

/*
 * Wraps content that should come into focus as it scrolls into view, once.
 * The motion itself lives in globals.css (search "Scroll reveals"):
 *
 *   text   rises 12px out of a soft blur. For paragraphs, labels, captions.
 *   words  each word of a title rises out of a blur in turn; pair it with
 *          splitWords() on the children.
 *   block  rises 16px, no blur. For large groups (cards, diagrams), where
 *          blur would be expensive.
 *   image  unmasked from the bottom while a child with .reveal-pic settles
 *          from a slight zoom. Give it the image's rounded corners and
 *          overflow-hidden.
 *   rule   draws in from the left.
 *   fade   opacity only.
 *   group  no motion of its own: children with .reveal-rise (or other
 *          classes in globals.css) move when it enters.
 *
 * `index` fixes the stagger step (each step is --reveal-stagger); without
 * it, things that enter together stagger in reading order.
 */

export type RevealKind = "text" | "words" | "block" | "image" | "rule" | "fade" | "group";

type RevealProps = React.HTMLAttributes<HTMLElement> & {
  as?: React.ElementType;
  kind?: RevealKind;
  index?: number;
};

const Reveal = ({ as: Tag = "div", kind = "text", index, style, children, ...rest }: RevealProps) => {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observeReveal(el);
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal={kind}
      data-reveal-index={index}
      style={index === undefined ? style : ({ ...style, "--reveal-i": index } as React.CSSProperties)}
      {...rest}
    >
      {children}
    </Tag>
  );
};

// Children with fragments opened up, so <>{a}{b}</> counts as two.
const flatten = (children: React.ReactNode): React.ReactNode[] =>
  React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? flatten(child.props.children)
      : [child],
  );

/** Wraps each child in its own Reveal, so a run of paragraphs cascades. */
export const RevealEach = ({
  children,
  kind = "text",
}: {
  children: React.ReactNode;
  kind?: RevealKind;
}) => (
  <>
    {flatten(children).map((child, i) => (
      <Reveal key={React.isValidElement(child) && child.key != null ? child.key : i} kind={kind}>
        {child}
      </Reveal>
    ))}
  </>
);

export default Reveal;
