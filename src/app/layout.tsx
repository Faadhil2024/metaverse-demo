import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import SiteShell from "@/components/SiteShell";
import "./globals.css";

const title = "Metaverse | Interactive art exhibitions";
const description = "Explore virtual exhibitions, read the stories behind artworks and scan a piece to experience it in augmented reality.";
const image = { url: "/step-upload.png", width: 823, height: 805, alt: "A koi painting from the Metaverse gallery" };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://metaverse-demo-one.vercel.app"),
  title: { default: title, template: "%s | Metaverse" },
  description,
  openGraph: { type: "website", siteName: "Metaverse", title, description, images: [image] },
  twitter: { card: "summary", title, description, images: [image] },
};

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="flex min-h-svh flex-col">
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
