import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./shimmer.css";
import "./perspectives.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${protocol}://${host}` : "https://kyledrobinson.com";
  const socialImage = new URL("/og-canadian.png", origin).toString();

  return {
    title: "CHROMATIC — Colour intelligence, applied",
    description:
      "Proudly Canadian. Turn any seed colour into a perceptual scale, accessible interface, strategic palette, and production-ready CSS. Designed in Toronto by Kyle D. Robinson.",
    applicationName: "CHROMATIC",
    authors: [{ name: "Kyle D. Robinson", url: "https://kyledrobinson.com" }],
    keywords: [
      "colour system",
      "OKLCH",
      "CSS colour",
      "design tokens",
      "accessibility",
      "Kyle D. Robinson",
    ],
    icons: {
      icon: "/icon.png",
      shortcut: "/icon.png",
    },
    openGraph: {
      title: "CHROMATIC — From a swatch to a system.",
      description:
        "Proudly Canadian colour intelligence for designers who ship, by Kyle D. Robinson.",
      type: "website",
      locale: "en_CA",
      images: [{ url: socialImage, width: 1731, height: 909, alt: "CHROMATIC — From a swatch to a system." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "CHROMATIC — From a swatch to a system.",
      description:
        "Proudly Canadian colour intelligence for designers who ship, by Kyle D. Robinson.",
      images: [socialImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-CA" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const mode = localStorage.getItem("chromatic.appearance");
            if (mode === "light" || mode === "dark") document.documentElement.dataset.appearance = mode;
          } catch {}
        ` }} />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
