import type { Metadata } from "next";
import "./globals.css";
import { auth } from "@/lib/auth";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "PopupKit — Exit intent & conversion popups",
    template: "%s | PopupKit",
  },
  description:
    "Behavioral popup overlays for indie SaaS. Exit intent, lead capture, and conversion nudges at 1/5th the price of OptinMonster.",
  keywords: [
    "exit intent",
    "popup",
    "conversion optimization",
    "lead capture",
    "saas",
    "a/b testing",
  ],
  authors: [{ name: "ThreeStack", url: "https://threestack.io" }],
  creator: "ThreeStack",
  metadataBase: new URL("https://popupkit.threestack.io"),
  alternates: {
    canonical: "https://popupkit.threestack.io",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://popupkit.threestack.io",
    siteName: "PopupKit",
    title: "PopupKit — Exit intent & conversion popups",
    description:
      "Behavioral popup overlays for indie SaaS. 1 script tag. Exit intent, scroll triggers, A/B testing. $9/mo.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "PopupKit — Conversion popups for indie SaaS",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PopupKit — Exit intent & conversion popups",
    description: "Behavioral popup overlays for indie SaaS. $9/mo.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en">
      <body>
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
