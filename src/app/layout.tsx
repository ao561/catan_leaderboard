import type { Metadata, Viewport } from "next";
import { Cinzel, Lora } from "next/font/google";
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { NavProgress } from "@/components/nav-progress";
import { InstallHint } from "@/components/install-hint";
import "./globals.css";

const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["400", "700", "900"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });

// Absolute base for link previews. Set NEXT_PUBLIC_SITE_URL, or on Vercel it falls back to the production domain.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Catan Leaderboard", template: "%s · Catan Leaderboard" },
  description: "Who rules the island? Wins, games and stats for our Catan group.",
  applicationName: "Catan Leaderboard",
  appleWebApp: { capable: true, title: "Catan", statusBarStyle: "black-translucent" },
  openGraph: {
    siteName: "Catan Leaderboard",
    type: "website",
    title: "Catan Leaderboard",
    description: "Who rules the island? Wins, ratings and live games for our Catan group.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#6e4325",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cinzel.variable} ${lora.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Suspense>
          <NavProgress />
        </Suspense>
        <Nav />
        <main
          id="main"
          tabIndex={-1}
          className="outline-none mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-[calc(2.5rem+env(safe-area-inset-bottom))]"
        >
          {children}
        </main>
        <InstallHint />
      </body>
    </html>
  );
}
