import { notFound } from "next/navigation";
import OgScene from "./OgScene";

/*
 * Dev-only stage for the animated OG image (public/images/og-image.gif).
 * scripts/capture-og.mjs steps it frame by frame. Not served in production.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <OgScene />;
}
