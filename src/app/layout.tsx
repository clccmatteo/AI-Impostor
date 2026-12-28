import type { Metadata, Viewport } from "next";
import { Bowlby_One, Sofia_Sans } from "next/font/google";
import "./globals.css";

const title = Bowlby_One({ weight: "400", subsets: ["latin"], variable: "--font-title" });
const body = Sofia_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Impostor, a word game against five AIs",
  description: "Sit at a table with five AI models. Everyone gets the same secret word except one player. Give one-word clues, then vote.",
};

export const viewport: Viewport = { themeColor: "#b9d6e3", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${title.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
