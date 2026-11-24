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
    <aside className="my-6 rounded-lg border border-zinc-800 bg-[#111113] p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="font-mono text-xs text-emerald-400 tracking-wide font-medium">
            {title}
          </span>
        </div>
        <span className="font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
          ADR
        </span>
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
          Decision
        </div>
        <p className="text-sm text-zinc-200 leading-relaxed">{decision}</p>
      </div>
      <div className="space-y-1 pt-1 border-t border-zinc-800/40">
        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
          Trade-off & Rationale
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">{tradeoff}</p>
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
    <div className="my-6 rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800/80 bg-zinc-950/60 text-xs font-mono text-zinc-500">
        <span className="text-[11px] tracking-wide text-zinc-400">code</span>
        <CopyButton text={textContent} />
      </div>
      <pre
        className={cn(
          "p-4 font-mono text-xs text-zinc-200 overflow-x-auto leading-relaxed",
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
        "text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50 mt-10 mb-4 pb-2 border-b border-zinc-800",
        className
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className={cn(
        "text-lg sm:text-xl font-semibold tracking-tight text-zinc-100 mt-8 mb-3 pb-1.5 border-b border-zinc-800/80",
        className
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className={cn(
        "text-sm sm:text-base font-medium tracking-tight text-zinc-200 mt-6 mb-2",
        className
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className={cn("text-sm text-zinc-300 leading-relaxed my-3", className)}
      {...props}
    />
  ),
  ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul
      className={cn("list-disc list-outside pl-5 space-y-1.5 my-3 text-sm text-zinc-300", className)}
      {...props}
    />
  ),
  ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className={cn("list-decimal list-outside pl-5 space-y-1.5 my-3 text-sm text-zinc-300", className)}
      {...props}
    />
  ),
  li: ({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) => (
    <li className={cn("text-sm text-zinc-300 leading-relaxed", className)} {...props} />
  ),
  blockquote: ({ className, ...props }: React.BlockquoteHTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className={cn(
        "border-l-2 border-zinc-700 pl-4 py-1.5 my-4 italic text-zinc-400 bg-zinc-900/30 rounded-r",
        className
      )}
      {...props}
    />
  ),
  table: ({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) => (
    <div className="overflow-x-auto my-6 border border-zinc-800 rounded-lg">
      <table className={cn("w-full text-xs text-left", className)} {...props} />
    </div>
  ),
  th: ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th
      className={cn(
        "px-4 py-2.5 bg-[#111113] font-mono font-medium text-zinc-300 border-b border-zinc-800",
        className
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td
      className={cn("px-4 py-2 border-t border-zinc-800/60 text-zinc-400", className)}
      {...props}
    />
  ),
  code: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    // When code is inside pre, let pre handle styling
    const isInline = !className?.includes("hljs");
    return (
      <code
        className={cn(
          isInline
            ? "font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-800/70 text-zinc-200 border border-zinc-700/50"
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
            "text-emerald-400 hover:text-emerald-300 underline underline-offset-4 transition-colors",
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
          "text-emerald-400 hover:text-emerald-300 underline underline-offset-4 transition-colors",
          className
        )}
        {...props}
      />
    );
  },
  Adr,
};

