import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Shell } from "@/components/shell";
import { brand } from "@/lib/brand.config";

export const metadata: Metadata = { title: `${brand.company} Design System`, description: `${brand.company} living brand identity portal` };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,slnt,wdth,wght@8..144,-10..0,25..151,100..1000&family=Inter:opsz,wght@14..32,100..900&family=Playfair+Display:wght@400..900&display=swap" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
