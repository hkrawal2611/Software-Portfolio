import Link from "next/link";
import type { ProfileIdentity } from "@/data/profile";

interface FooterProps {
  name: string;
  links: ProfileIdentity["links"];
}

export function Footer({ name, links }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-hairline/80 bg-canvas transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          <span>&copy; 2026 {name}</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="font-mono tabular-nums text-ink-muted">v1.0.0</span>
        </div>

        <div className="flex items-center gap-5 text-ink-secondary">
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>Status</span>
          </Link>
          <Link href="/admin" className="hover:text-ink transition-colors">
            Admin
          </Link>
          <a
            href={links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            GitHub
          </a>
          <a
            href={links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            LinkedIn
          </a>
          <a href={links.email} className="hover:text-ink transition-colors">
            Email
          </a>
        </div>
      </div>
    </footer>
  );
}
