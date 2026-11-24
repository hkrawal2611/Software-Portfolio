import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TerminalDrawer } from "@/components/layout/TerminalDrawer";
import { AmbientTelemetryBar } from "@/components/layout/AmbientTelemetryBar";
import { ConsoleEasterEgg } from "@/components/layout/ConsoleEasterEgg";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Harsh Raval — Software Developer",
  description: "Minimalist, modern software engineering portfolio and digital garden.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090B] text-[#FAFAFA] font-sans pb-10 selection:bg-zinc-800 selection:text-zinc-100">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <TerminalDrawer />
        <AmbientTelemetryBar />
        <ConsoleEasterEgg />
      </body>
    </html>
  );
}
