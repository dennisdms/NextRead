import type { Metadata, Viewport } from "next";
import { Barlow_Semi_Condensed, Literata } from "next/font/google";
import "./globals.css";

const literata = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-reading",
});

const barlow = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-label",
});

export const metadata: Metadata = { title: "NextRead" };
export const viewport: Viewport = { themeColor: "#EEF1EA" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${literata.variable} ${barlow.variable}`}>
      <body>{children}</body>
    </html>
  );
}
