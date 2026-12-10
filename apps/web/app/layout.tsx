import type { Metadata } from "next";
import { Geist_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const heading = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-heading" });
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-body" });
const ledger = Geist_Mono({ subsets: ["latin"], variable: "--font-ledger" });

export const metadata: Metadata = {
  title: { default: "Hourglass", template: "%s · Hourglass" },
  description: "Know the day a creator ad's usage rights run out.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${ledger.variable}`}>
      <body>{children}</body>
    </html>
  );
}
