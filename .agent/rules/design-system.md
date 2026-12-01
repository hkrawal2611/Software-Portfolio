# Design System: Obsidian Editorial

Ultra-minimalistic, high-contrast dark and light editorial themes inspired by Linear and Vercel.

## 1. Aesthetic & Principles
- **Style Name**: Obsidian Editorial
- **Visual Feel**: Monastic, technical, quiet confidence, utility-driven, high contrast.
- **Strict Bans**:
  - NO purple, pink, or saturated neon gradients.
  - NO heavy, blurry drop shadows or colorful glow halos.
  - NO skill percentage bars or proficiency meters.
  - NO emoji spam in navigation, buttons, badges, or UI chrome (use crisp Lucide icons sparingly or clean text).
  - NO bouncy, jittery, or gimmicky animations. Subtle transitions only (150ms-200ms ease).

## 2. Dual-Theme Palette (Obsidian Dark + Alabaster Light)
Themes switch via `.dark` / `.light` on `<html>` (`localStorage` key `obsidian_theme`, defaulting to `"dark"`) and semantic CSS tokens in `src/app/globals.css`:

- **Obsidian Dark (`.dark` — Default)**:
  - Canvas (`bg-canvas`): `#09090B`
  - Surface / Cards (`bg-surface`): `#111113`
  - Elevated Surface (`bg-surface-elevated`): `#18181B`
  - Borders (`border-hairline` / `border-hairline-hover`): `#27272A` / `#3F3F46`
  - Text (`text-ink`, `text-ink-secondary`, `text-ink-muted`): `#FAFAFA`, `#D4D4D8`, `#71717A`
  - Emerald Accent (`text-accent`, `text-accent-text`): `#10B981`, `#34D399`

- **Alabaster Light (`:root` / `.light`)**:
  - Canvas (`bg-canvas`): `#FAFAFA`
  - Surface / Cards (`bg-surface`): `#FFFFFF`
  - Elevated Surface (`bg-surface-elevated`): `#F4F4F5`
  - Borders (`border-hairline` / `border-hairline-hover`): `#E4E4E7` / `#D4D4D8`
  - Text (`text-ink`, `text-ink-secondary`, `text-ink-muted`): `#09090B`, `#3F3F46`, `#71717A`
  - Emerald Accent (`text-accent`, `text-accent-text`): `#059669`, `#047857`

## 3. Typography
- **UI & Headings**: `Geist` (`--font-geist-sans`), tracking tight (`tracking-tight`), crisp weight hierarchy (font-normal to font-semibold).
- **Metadata, Code, Dates, Tags**: `Geist_Mono` (`--font-geist-mono`), `font-mono`, with `tabular-nums` for timestamps and metrics.

## 4. Spacing & Layout
- **Containers**:
  - Primary default: `max-w-4xl mx-auto px-4 sm:px-6`
  - Extended views (`/lab`, `/activity`): `max-w-5xl mx-auto px-4 sm:px-6`
- **Separators**: Crisp `1px` dividers (`border-t border-hairline/80` or `divide-hairline/70`).
- **Whitespace**: Generous vertical padding (`py-12` to `py-20` on pages, `gap-4` to `gap-8` in grids).
