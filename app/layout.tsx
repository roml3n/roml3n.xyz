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
  // With www: the bare domain redirects there, and link-preview crawlers don't
  // reliably follow a redirect to fetch an image.
  metadataBase: new URL("https://www.roml3n.com"),
  // Each page sets its own title; the name is added here.
  title: {
    default: "Roman Lenjo | Product designer",
    template: "%s | Roman Lenjo",
  },
  description: "A product designer designing for humans.",
  // The GIF loops the TV on the hill; apps that don't animate previews show
  // its first frame. X never animates them, so its card gets the sharper
  // PNG still.
  openGraph: {
    images: [
      {
        url: "/images/og-image.gif",
        width: 960,
        height: 504,
        type: "image/gif",
        alt: "Roman is a designer who builds: an old TV on a grassy hill",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [{ url: "/images/og-image.png", width: 1200, height: 630 }],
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
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${ppNeueMontreal.variable} ${seasonMix.variable} antialiased scroll-smooth`}
      >
        {/* Google Analytics. The queue stub is tiny and runs right after
            hydration, so the first page view is recorded even if the visitor
            leaves early. The ~190KB library itself waits for the browser to
            go idle after load (lazyOnload): it was the single biggest source
            of main-thread blocking on mobile, and it drains the queue when
            it arrives. */}
        {/* Arms the scroll reveals (globals.css, "Scroll reveals") before
            first paint, so nothing flashes in and then hides. If the page has
            reveals but none has hooked up within 4s (JavaScript failed or is
            very slow), it disarms them, so content is never left hidden. */}
        <Script id="reveal-ready" strategy="beforeInteractive">
          {`document.documentElement.classList.add('reveal-ready');setTimeout(function(){if(!window.__revealReady&&document.querySelector('[data-reveal]'))document.documentElement.classList.remove('reveal-ready')},4000);`}
        </Script>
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
