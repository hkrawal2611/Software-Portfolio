import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";

export interface AdrProps {
  title: string;
  decision: string;
  tradeoff: string;
}

export function Adr({ title, decision, tradeoff }: AdrProps) {
  return (
    <aside className="my-6 rounded-lg border border-hairline bg-surface p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-hairline/80 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <span className="font-mono text-xs text-accent-text tracking-wide font-medium">
            {title}
          </span>
        </div>
        <span className="font-mono text-[11px] text-ink-muted uppercase tracking-wider">
          ADR
        </span>
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
          Decision
        </div>
        <p className="text-sm text-ink leading-relaxed">{decision}</p>
      </div>
      <div className="space-y-1 pt-1 border-t border-hairline/40">
        <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
          Trade-off &amp; Rationale
        </div>
        <p className="text-xs text-ink-secondary leading-relaxed">{tradeoff}</p>
      </div>
    </aside>
  );
}

function extractText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return children.toString();
  if (Array.isArray(children)) return children.map(extractText).join("");
  if (React.isValidElement(children)) {
    const props = children.props as { children?: React.ReactNode };
    return extractText(props.children);
  }
  return "";
}

interface PreProps extends React.HTMLAttributes<HTMLPreElement> {
  "data-language"?: string;
}

export function Pre({ children, className, ...props }: PreProps) {
  const textContent = extractText(children);

  return (
    <div className="my-6 rounded-lg border border-hairline bg-surface overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-hairline/80 bg-surface-subtle text-xs font-mono text-ink-muted">
        <span className="text-[11px] tracking-wide text-ink-muted">code</span>
        <CopyButton text={textContent} />
      </div>
      <pre
        className={cn(
          "p-4 font-mono text-xs text-ink overflow-x-auto leading-relaxed",
          className
        )}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
}

export const mdxComponents = {
  h1: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      className={cn(
        "text-2xl sm:text-3xl font-semibold tracking-tight text-ink mt-10 mb-4 pb-2 border-b border-hairline",
        className
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className={cn(
        "text-lg sm:text-xl font-semibold tracking-tight text-ink mt-8 mb-3 pb-1.5 border-b border-hairline/80",
        className
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className={cn(
        "text-sm sm:text-base font-medium tracking-tight text-ink mt-6 mb-2",
        className
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className={cn("text-sm text-ink-secondary leading-relaxed my-3", className)}
      {...props}
    />
  ),
  ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul
      className={cn("list-disc list-outside pl-5 space-y-1.5 my-3 text-sm text-ink-secondary", className)}
      {...props}
    />
  ),
  ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className={cn("list-decimal list-outside pl-5 space-y-1.5 my-3 text-sm text-ink-secondary", className)}
      {...props}
    />
  ),
  li: ({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) => (
    <li className={cn("text-sm text-ink-secondary leading-relaxed", className)} {...props} />
  ),
  blockquote: ({ className, ...props }: React.BlockquoteHTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className={cn(
        "border-l-2 border-hairline-hover pl-4 py-1.5 my-4 italic text-ink-muted bg-surface-subtle rounded-r",
        className
      )}
      {...props}
    />
  ),
  table: ({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) => (
    <div className="overflow-x-auto my-6 border border-hairline rounded-lg">
      <table className={cn("w-full text-xs text-left", className)} {...props} />
    </div>
  ),
  th: ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th
      className={cn(
        "px-4 py-2.5 bg-surface font-mono font-medium text-ink border-b border-hairline",
        className
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td
      className={cn("px-4 py-2 border-t border-hairline/60 text-ink-secondary", className)}
      {...props}
    />
  ),
  code: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    const isInline = !className?.includes("hljs");
    return (
      <code
        className={cn(
          isInline
            ? "font-mono text-xs px-1.5 py-0.5 rounded bg-surface-elevated text-ink border border-hairline"
            : "font-mono text-xs",
          className
        )}
        {...props}
      />
    );
  },
  pre: Pre,
  a: ({ className, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isInternal = href && (href.startsWith("/") || href.startsWith("#"));
    if (isInternal) {
      return (
        <Link
          href={href}
          className={cn(
            "text-accent-text hover:text-accent underline underline-offset-4 transition-colors",
            className
          )}
          {...props}
        />
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "text-accent-text hover:text-accent underline underline-offset-4 transition-colors",
          className
        )}
        {...props}
      />
    );
  },
  Adr,
};
