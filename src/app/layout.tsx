import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, DM_Sans, Hind, Kalam } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { preload } from "react-dom";
import { CrayonDefs } from "@/components/brand/doodle";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Providers } from "@/components/layout/providers";
import { Toaster } from "@/components/ui/feedback";
import { asset, SITE_URL } from "@/lib/site";
import "./globals.css";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel", display: "swap" });
const dm = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-dm", display: "swap" });
const kalam = Kalam({
  weight: ["400"],
  subsets: ["latin", "devanagari"],
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});
/** Hindi in the interface font stack. The file is only fetched when a page actually contains Devanagari. */
const hind = Hind({
  weight: ["400", "700"],
  subsets: ["devanagari"],
  variable: "--font-hind",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  // The folder is added by asset() and by Next.js itself, so the base is the bare domain.
  metadataBase: new URL("/", SITE_URL),
  title: { default: "Avara: Life happens outside", template: "%s | Avara" },
  description:
    "Avara helps you find somewhere to go, from a free evening nearby to a week in the mountains, and plans it with you.",
  applicationName: "Avara",
  openGraph: {
    title: "Avara: Life happens outside",
    description: "From spontaneous plans to unforgettable getaways. Let's find somewhere to go.",
    type: "website",
    locale: "en_IN",
    siteName: "Avara",
  },
};
export const viewport: Viewport = {
  themeColor: "#014046",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const GRAIN = asset("/textures/grain.webp");

export default function RootLayout({ children }: { children: ReactNode }) {
  // Every sheet of paper wears this texture, and the browser would otherwise only find it once the styles are in.
  preload(GRAIN, { as: "image", fetchPriority: "high" });
  return (
    <html
      lang="en-IN"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${bagel.variable} ${dm.variable} ${kalam.variable} ${hind.variable} antialiased`}
      style={{ "--grain": `url(${GRAIN})` } as CSSProperties}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(c){c.add('js');addEventListener('load',function(){(window.requestIdleCallback||setTimeout)(function(){c.add('settled')})})})(document.documentElement.classList)",
          }}
        />
      </head>
      <body>
        <CrayonDefs />
        <Providers>
          <Navbar />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
