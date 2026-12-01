import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { LiveChrome } from "@/components/layout/LiveChrome";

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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("obsidian_theme");var r=document.documentElement;if(t==="light"){r.classList.remove("dark");r.classList.add("light");r.setAttribute("data-theme","light");}else{r.classList.add("dark");r.classList.remove("light");r.setAttribute("data-theme","dark");}}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans pb-10 selection:bg-surface-elevated selection:text-ink transition-colors duration-150">
        <Navbar />
        <LiveChrome>{children}</LiveChrome>
      </body>
    </html>
  );
}
