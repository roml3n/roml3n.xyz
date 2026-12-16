import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import Header from "@/app/components/Header.jsx";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";
import Footer from "./components/Footer";
import { workProjects } from "./data/workProjects";
import { PHOTO_COUNT } from "./data/photos";
import { getWritingPosts } from "@/lib/getWritingPosts";
import CustomCursor from "./components/cursor/CustomCursor";
import ScrollProgress from "./components/ScrollProgress";

const ppNeueMontreal = localFont({
  src: [
    {
      path: "./fonts/ppneuemontreal-book.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/ppneuemontreal-medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-pp-neue-montreal",
  display: "swap",
});

const seasonMix = localFont({
  src: "./fonts/SeasonMix-TRIAL-Regular.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-season-mix",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Roman Lenjo",
  description: "A product designer designing for humans.",
  openGraph: {
    images: [
      {
        url: "https://roml3n.xyz/images/og-image.png",
      },
    ],
  },
};

const GA_ID = "G-Y3VRTMW2YP";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const writingMenuPosts = await getWritingPosts(20);

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${ppNeueMontreal.variable} ${seasonMix.variable} antialiased scroll-smooth`}
      >
        {/* Google Analytics. The queue stub is tiny and runs right after
            hydration, so the first page view is recorded even if the visitor
            leaves early. The ~190KB library itself waits for the browser to
            go idle after load (lazyOnload): it was the single biggest source
            of main-thread blocking on mobile, and it drains the queue when
            it arrives. */}
        <Script id="gtag-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
        </Script>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="lazyOnload"
        />
        <Analytics />
        <SpeedInsights />

        <ScrollProgress />
        <Header
          menuCounts={{
            work: workProjects.length,
            writing: writingMenuPosts.length,
            photos: PHOTO_COUNT,
          }}
        />
        {/* A full-height column: short pages stretch to meet the footer
            instead of leaving it floating mid-screen or forcing a scroll. */}
        <main className="w-[90%] md:w-[80%] mx-auto max-w-7xl flex min-h-[100dvh] flex-col">
          <div className="flex-1">{children}</div>

          <Footer />
        </main>
        <CustomCursor />
      </body>
    </html>
  );
}
