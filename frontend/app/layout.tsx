import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Shell } from "./shell";
import "./globals.css";
export const metadata: Metadata = {
  title: "DiagramOS — Multilingual diagram studio",
  description:
    "Turn educational diagrams into editable multilingual SVG graphics.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={GeistSans.className}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
