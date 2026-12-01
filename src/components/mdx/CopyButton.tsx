"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  text: string;
}

export function CopyButton({ text }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback or ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors focus:outline-none"
      aria-label={copied ? "Copied code" : "Copy code"}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-accent-text" />
      ) : (
        <Copy className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
