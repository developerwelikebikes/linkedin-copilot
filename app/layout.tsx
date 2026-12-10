import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import Nav from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LinkedIn Copilot - your career coach",
  description: "Talk for a minute: see how AI changes your job, fix your LinkedIn for recruiters, post about it, and break the ice with anyone.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Suspense fallback={<div className="h-16 border-b border-edge" />}>
          <Nav />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">{children}</main>
        <footer className="border-t border-edge px-4 py-4 text-center text-sm text-mute">
          Built at the Claude Impact Lab by SMASH-D · Your career data stays in this browser. Event cards: only what you share, deleted after 24 h.
        </footer>
      </body>
    </html>
  );
}
