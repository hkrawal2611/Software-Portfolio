# Design System: Obsidian Editorial

Ultra-minimalistic, high-contrast dark mode inspired by Linear and Vercel.

## 1. Aesthetic & Principles
- **Style Name**: Obsidian Editorial
- **Visual Feel**: Monastic, technical, quiet confidence, utility-driven, high contrast.
- **Strict Bans**:
  - NO purple, pink, or saturated neon gradients.
  - NO heavy, blurry drop shadows or colorful glow halos.
  - NO skill percentage bars or proficiency meters.
  - NO emoji spam in navigation, buttons, badges, or UI chrome (use crisp Lucide icons sparingly or clean text).
  - NO bouncy, jittery, or gimmicky animations. Subtle transitions only (150ms-200ms ease).

## 2. Palette
- **Background**: `#09090B` (`zinc-950`)
- **Surface / Cards**: `#111113` (`bg-[#111113]`)
- **Borders & Dividers**:
  - Default: `1px solid #27272A` (`border-zinc-800` or `border-[#27272A]`)
  - Hover / Interactive: `#3F3F46` (`hover:border-zinc-700` or `hover:border-[#3F3F46]`)
- **Typography Colors**:
  - Primary Text: `#FAFAFA` (`zinc-50` / `#FAFAFA`)
  - Secondary Text: `#A1A1AA` (`zinc-400` / `#A1A1AA`)
  - Muted / Meta Text: `#71717A` (`zinc-500` / `#71717A`)
- **Single Accent Color**:
  - Emerald 500 (`#10B981`)
  - Usage: Apply sparingly for live status indicators (pulsing dot), terminal prompt symbols (`$`, `~/`), and active route/filter indicators.

## 3. Typography
- **UI & Headings**: `Geist` (`--font-geist-sans`), tracking tight (`tracking-tight`), crisp weight hierarchy (font-normal to font-semibold).
- **Metadata, Code, Dates, Tags**: `Geist_Mono` (`--font-geist-mono`), `font-mono`, with `tabular-nums` for timestamps and metrics.

## 4. Spacing & Layout
- **Containers**:
  - Primary default: `max-w-4xl mx-auto px-4 sm:px-6`
  - Extended views (`/lab`, `/activity`): `max-w-5xl mx-auto px-4 sm:px-6`
- **Separators**: Crisp `1px` dividers (`border-t border-zinc-800/80` or `divide-zinc-800/60`).
- **Whitespace**: Generous vertical padding (`py-12` to `py-20` on pages, `gap-4` to `gap-8` in grids).

