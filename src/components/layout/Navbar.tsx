"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  label: string;
  href: string;
}

const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Activity", href: "/activity" },
  { label: "Garden", href: "/garden" },
  { label: "Lab", href: "/lab" },
  { label: "Now", href: "/now" },
  { label: "Uses", href: "/uses" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline/80 bg-canvas/85 backdrop-blur-md transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Brand Mark */}
        <Link
          href="/"
          className="font-mono text-sm tracking-tight text-ink hover:text-accent-text transition-colors flex items-center gap-1.5 focus:outline-none"
        >
          <span className="text-accent font-semibold">~/</span>
          <span>harsh</span>
        </Link>

        {/* Desktop Nav + Theme Toggle + Terminal Shortcut */}
        <div className="flex items-center gap-2">
          <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                    active
                      ? "text-ink bg-surface-elevated"
                      : "text-ink-muted hover:text-ink hover:bg-surface-elevated/60"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("harsh:toggle-terminal"))}
            aria-label="Open interactive terminal CLI"
            title="Open terminal (Cmd+K / ~)"
            className="inline-flex items-center gap-1 h-7 px-2 rounded border border-hairline bg-surface hover:border-hairline-hover font-mono text-[11px] text-ink-muted hover:text-ink transition-colors focus:outline-none"
          >
            <span className="text-accent">&gt;_</span>
            <span>&#8984;K</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors focus:outline-none"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-hairline/80 bg-canvas px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "block px-3 py-2 text-sm font-medium rounded-md transition-colors",
                  active
                    ? "text-ink bg-surface-elevated"
                    : "text-ink-muted hover:text-ink hover:bg-surface-elevated/60"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
