"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle } from "lucide-react";

interface AdminLoginFormProps {
  configured: boolean;
}

export function AdminLoginForm({ configured }: AdminLoginFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!password.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!configured) {
    return (
      <div className="max-w-lg mx-auto rounded-lg border border-hairline bg-surface p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-mono text-amber-600 dark:text-amber-400">
          <AlertCircle className="w-4 h-4" />
          <span>ADMIN_PASSWORD NOT CONFIGURED</span>
        </div>
        <p className="text-sm text-ink-secondary leading-relaxed">
          To enable the protected publishing studio, add <code className="font-mono text-ink">ADMIN_PASSWORD</code> to{" "}
          <code className="font-mono text-ink">.env.local</code> (or Docker environment) and restart the server.
        </p>
        <pre className="p-3 rounded border border-hairline bg-canvas font-mono text-xs text-ink-secondary overflow-x-auto">
{`ADMIN_PASSWORD="your-strong-passphrase"
GITHUB_USERNAME="your-github-handle"
LEETCODE_USERNAME="your-leetcode-handle"`}
        </pre>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="max-w-md mx-auto rounded-lg border border-hairline bg-surface p-6 space-y-4"
    >
      <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
        <Lock className="w-3.5 h-3.5 text-accent" />
        <span>ADMIN AUTHENTICATION</span>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="admin-password" className="block text-xs font-mono text-ink-secondary">
          Passphrase
        </label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter ADMIN_PASSWORD..."
          required
          autoFocus
          className="w-full px-3 py-2 rounded-md border border-hairline bg-canvas text-xs font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:border-hairline-hover"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs font-mono text-red-600 dark:text-red-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2 px-4 rounded-md border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors disabled:opacity-50"
      >
        {submitting ? "Verifying..." : "Unlock Studio"}
      </button>
    </form>
  );
}

