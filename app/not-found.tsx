import type { Metadata } from "next";

import NotFoundTv from "@/app/components/tv404/NotFoundTv";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return <NotFoundTv />;
}
