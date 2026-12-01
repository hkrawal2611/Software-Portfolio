"use client";

import { useEffect } from "react";
import type { ProfileData } from "@/data/profile";
import type { HarshConsoleApi } from "@/types/window";

let consoleBannerPrinted = false;

interface ConsoleEasterEggProps {
  profileData: ProfileData;
}

export function ConsoleEasterEgg({ profileData }: ConsoleEasterEggProps) {
  useEffect(() => {
    const api: HarshConsoleApi = {
      help: () => {
        const msg = [
          "Available window.__harsh commands:",
          "  window.__harsh.help()           -> Show this help menu",
          "  window.__harsh.contact()        -> Print email, GitHub & LinkedIn",
          "  window.__harsh.stack()          -> Print core Adopt / Trial / Assess stack",
          "  window.__harsh.solve(answer?)   -> Take the PostgreSQL planner edge-case challenge",
        ].join("\n");
        console.info(`%c${msg}`, "color: #A1A1AA; font-family: monospace;");
        return msg;
      },
      contact: () => {
        const { links } = profileData.identity;
        const msg = [
          `Email:    ${links.email.replace(/^mailto:/, "")}`,
          `GitHub:   ${links.github}`,
          `LinkedIn: ${links.linkedin}`,
          `Resume:   ${links.resume}`,
        ].join("\n");
        console.info(`%c${msg}`, "color: #10B981; font-family: monospace;");
        return msg;
      },
      stack: () => {
        const adopt = profileData.techRadar
          .filter((t) => t.status === "Adopt")
          .map((t) => t.name)
          .join(", ");
        const trial = profileData.techRadar
          .filter((t) => t.status === "Trial")
          .map((t) => t.name)
          .join(", ");
        const assess = profileData.techRadar
          .filter((t) => t.status === "Assess")
          .map((t) => t.name)
          .join(", ");
        const msg = `ADOPT: ${adopt}\nTRIAL: ${trial}\nASSESS: ${assess}`;
        console.info(`%c${msg}`, "color: #FAFAFA; font-family: monospace;");
        return msg;
      },
      solve: (answer?: string) => {
        if (!answer || answer.trim().length === 0) {
          const riddle = [
            "[RIDDLE] PostgreSQL Partial Index Planner Trap:",
            "You create: CREATE INDEX idx_pending ON jobs (created_at) WHERE status = 'pending';",
            "Yet in production, `SELECT id FROM jobs WHERE status = $1` falls back to a sequential scan.",
            "Why does the planner skip the partial index?",
            "Submit with: window.__harsh.solve('your explanation')",
          ].join("\n");
          console.info(`%c${riddle}`, "color: #F59E0B; font-family: monospace;");
          return riddle;
        }

        const normalized = answer.toLowerCase();
        const acceptedTerms = [
          "literal",
          "bind",
          "parameter",
          "plan",
          "imply",
          "implication",
          "constant",
          "prepared",
          "predicate",
        ];

        const matched = acceptedTerms.some((term) => normalized.includes(term));
        if (matched) {
          const emailAddr = profileData.identity.links.email.replace(/^mailto:/, "");
          const success = [
            "[UNLOCKED] Spot on.",
            "PostgreSQL cannot prove `status = $1` implies `status = 'pending'` during generic plan generation without a literal constant.",
            "Tip: pass the literal status in SQL or inspect with EXPLAIN (ANALYZE, BUFFERS).",
            `Mention code OBSIDIAN-PG-PLAN if you drop a note at ${emailAddr}.`,
          ].join("\n");
          console.info(`%c${success}`, "color: #10B981; font-family: monospace; font-weight: bold;");
          return success;
        }

        const retry =
          "Not quite — think about how PostgreSQL handles bind parameters ($1) vs literal constants when proving partial-index predicate implication.";
        console.warn(`%c${retry}`, "color: #A1A1AA; font-family: monospace;");
        return retry;
      },
    };

    window.__harsh = api;

    if (!consoleBannerPrinted) {
      consoleBannerPrinted = true;
      const banner = [
        " _                     _       _            ",
        "| |__   __ _ _ __ ___ | |__   | | _____   __",
        "| '_ \\ / _` | '__/ __|| '_ \\  | |/ _ \\ \\ / /",
        "| | | | (_| | |  \\__ \\| | | |_| |  __/\\ V / ",
        "|_| |_|\\__,_|_|  |___/|_| |_(_)_|\\___| \\_/  ",
      ].join("\n");

      console.info(
        `%c${banner}\n%cObsidian Editorial System · Type window.__harsh.help() to inspect.`,
        "color: #10B981; font-family: monospace;",
        "color: #A1A1AA; font-family: monospace; font-size: 12px;"
      );
    }
  }, [profileData]);

  return null;
}
