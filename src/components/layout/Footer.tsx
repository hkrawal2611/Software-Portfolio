import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-800/80 bg-[#09090B]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <span>&copy; 2026 Harsh Raval</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="font-mono tabular-nums text-zinc-500">v0.1.0-alpha</span>
        </div>

        <div className="flex items-center gap-5 text-zinc-400">
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 hover:text-zinc-100 transition-colors"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Status</span>
          </Link>
          <Link
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            GitHub
          </Link>
          <Link
            href="https://linkedin.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            LinkedIn
          </Link>
          <Link
            href="mailto:hello@harsh.dev"
            className="hover:text-zinc-100 transition-colors"
          >
            Email
          </Link>
        </div>
      </div>
    </footer>
  );
}
