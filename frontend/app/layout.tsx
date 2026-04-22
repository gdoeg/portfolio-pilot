import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";

import { cn } from "@/lib/utils";
import Providers from "@/components/Providers";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "PortfolioPilot – AI-Powered Investment Dashboard",
  description: "Manage and analyze your investment portfolio with AI insights",
  icons: {
    icon: [{ url: "/favicon.svg?v=2", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full antialiased dark",
        manrope.variable,
        spaceGrotesk.variable
      )}
    >
      <body className="min-h-full font-sans text-slate-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
