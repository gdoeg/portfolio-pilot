import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PortfolioPilot – AI-Powered Investment Dashboard",
  description: "Manage and analyze your investment portfolio with AI insights",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full bg-[#080d1a] text-slate-100 font-sans">{children}</body>
    </html>
  );
}
