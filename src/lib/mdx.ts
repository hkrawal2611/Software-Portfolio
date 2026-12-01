import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import type { GardenKind } from "@/types/activity";

export interface ProjectFrontmatter {
  title: string;
  slug: string;
  date: string;
  featured: boolean;
  status: string;
  summary: string;
  recruiterImpact: string;
  architectureNote: string;
  metrics: string[];
  stack: string[];
  repoUrl?: string;
  liveUrl?: string;
}

export interface PageFrontmatter {
  title: string;
  slug: string;
  lastUpdated?: string;
  summary?: string;
  [key: string]: unknown;
}

export interface GardenFrontmatter {
  title: string;
  slug: string;
  date: string;
  kind: GardenKind;
  tags: string[];
  summary: string;
  readingTime: string;
}

const PROJECTS_PATH = path.join(process.cwd(), "content", "projects");
const PAGES_PATH = path.join(process.cwd(), "content", "pages");
const GARDEN_PATH = path.join(process.cwd(), "content", "garden");

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asGardenKind(value: unknown): GardenKind {
  if (value === "til" || value === "postmortem" || value === "note") {
    return value;
  }
  return "note";
}

export function estimateReadingTime(content: string): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 220));
  return `${minutes} min read`;
}

function parseProjectFrontmatter(
  data: Record<string, unknown>,
  fallbackSlug: string
): ProjectFrontmatter {
  return {
    title: asString(data.title, fallbackSlug),
    slug: asString(data.slug, fallbackSlug),
    date: asString(data.date),
    featured: Boolean(data.featured),
    status: asString(data.status, "Active"),
    summary: asString(data.summary),
    recruiterImpact: asString(data.recruiterImpact),
    architectureNote: asString(data.architectureNote),
    metrics: asStringArray(data.metrics),
    stack: asStringArray(data.stack),
    repoUrl: asOptionalString(data.repoUrl),
    liveUrl: asOptionalString(data.liveUrl),
  };
}

function parseGardenFrontmatter(
  data: Record<string, unknown>,
  fallbackSlug: string,
  content: string
): GardenFrontmatter {
  return {
    title: asString(data.title, fallbackSlug),
    slug: asString(data.slug, fallbackSlug),
    date: asString(data.date),
    kind: asGardenKind(data.kind),
    tags: asStringArray(data.tags),
    summary: asString(data.summary),
    readingTime: asString(data.readingTime, estimateReadingTime(content)),
  };
}

export async function getAllProjects(): Promise<
  Array<{ frontmatter: ProjectFrontmatter; content: string }>
> {
  try {
    const files = await fs.readdir(PROJECTS_PATH);
    const mdxFiles = files.filter((file) => file.endsWith(".mdx"));

    const projects = await Promise.all(
      mdxFiles.map(async (file) => {
        const filePath = path.join(PROJECTS_PATH, file);
        const source = await fs.readFile(filePath, "utf-8");
        const { data, content } = matter(source);
        const slug = file.replace(/\.mdx$/, "");
        return {
          frontmatter: parseProjectFrontmatter(data as Record<string, unknown>, slug),
          content,
        };
      })
    );

    return projects.sort((a, b) => (a.frontmatter.date < b.frontmatter.date ? 1 : -1));
  } catch {
    return [];
  }
}

export async function getProjectBySlug(
  slug: string
): Promise<{ frontmatter: ProjectFrontmatter; content: string } | null> {
  const safe = sanitizeSlug(slug);
  if (!safe) return null;
  try {
    const filePath = path.join(PROJECTS_PATH, `${safe}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    return {
      frontmatter: parseProjectFrontmatter(data as Record<string, unknown>, safe),
      content,
    };
  } catch {
    return null;
  }
}

export async function saveProjectMdx(
  frontmatter: ProjectFrontmatter,
  content: string
): Promise<ProjectFrontmatter> {
  const safeSlug = sanitizeSlug(frontmatter.slug || frontmatter.title);
  if (!safeSlug) {
    throw new Error("Invalid project slug.");
  }

  const normalized: ProjectFrontmatter = {
    ...frontmatter,
    slug: safeSlug,
  };

  const payload: Record<string, unknown> = {
    title: normalized.title,
    slug: normalized.slug,
    date: normalized.date,
    featured: normalized.featured,
    status: normalized.status,
    summary: normalized.summary,
    recruiterImpact: normalized.recruiterImpact,
    architectureNote: normalized.architectureNote,
    metrics: normalized.metrics,
    stack: normalized.stack,
  };
  if (normalized.repoUrl) payload.repoUrl = normalized.repoUrl;
  if (normalized.liveUrl) payload.liveUrl = normalized.liveUrl;

  const serialized = matter.stringify(content.trimStart(), payload);
  await fs.mkdir(PROJECTS_PATH, { recursive: true });
  await fs.writeFile(path.join(PROJECTS_PATH, `${safeSlug}.mdx`), serialized, "utf-8");
  return normalized;
}

export async function deleteProjectMdx(slug: string): Promise<boolean> {
  const safe = sanitizeSlug(slug);
  if (!safe) return false;
  try {
    await fs.unlink(path.join(PROJECTS_PATH, `${safe}.mdx`));
    return true;
  } catch {
    return false;
  }
}

export async function getPageMdx(
  slug: string
): Promise<{ frontmatter: PageFrontmatter; content: string } | null> {
  const safe = sanitizeSlug(slug);
  if (!safe) return null;
  try {
    const filePath = path.join(PAGES_PATH, `${safe}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    const record = data as Record<string, unknown>;

    const frontmatter: PageFrontmatter = {
      ...record,
      title: asString(record.title, safe),
      slug: asString(record.slug, safe),
      lastUpdated: asOptionalString(record.lastUpdated),
      summary: asOptionalString(record.summary),
    };

    return { frontmatter, content };
  } catch {
    return null;
  }
}

export async function savePageMdx(
  slug: string,
  meta: { title: string; lastUpdated: string; summary: string },
  content: string
): Promise<void> {
  const safe = sanitizeSlug(slug);
  if (safe !== "now" && safe !== "uses") {
    throw new Error("Only 'now' and 'uses' pages are editable here.");
  }

  const serialized = matter.stringify(content.trimStart(), {
    title: meta.title,
    slug: safe,
    lastUpdated: meta.lastUpdated,
    summary: meta.summary,
  });

  await fs.mkdir(PAGES_PATH, { recursive: true });
  await fs.writeFile(path.join(PAGES_PATH, `${safe}.mdx`), serialized, "utf-8");
}

export async function getAllGardenEntries(): Promise<
  Array<{ frontmatter: GardenFrontmatter; content: string }>
> {
  try {
    const files = await fs.readdir(GARDEN_PATH);
    const mdxFiles = files.filter((file) => file.endsWith(".mdx"));

    const entries = await Promise.all(
      mdxFiles.map(async (file) => {
        const filePath = path.join(GARDEN_PATH, file);
        const source = await fs.readFile(filePath, "utf-8");
        const { data, content } = matter(source);
        const slug = file.replace(/\.mdx$/, "");
        return {
          frontmatter: parseGardenFrontmatter(data as Record<string, unknown>, slug, content),
          content,
        };
      })
    );

    return entries.sort((a, b) => (a.frontmatter.date < b.frontmatter.date ? 1 : -1));
  } catch {
    return [];
  }
}

export async function getGardenEntryBySlug(
  slug: string
): Promise<{ frontmatter: GardenFrontmatter; content: string } | null> {
  const safe = sanitizeSlug(slug);
  if (!safe) return null;
  try {
    const filePath = path.join(GARDEN_PATH, `${safe}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    return {
      frontmatter: parseGardenFrontmatter(data as Record<string, unknown>, safe, content),
      content,
    };
  } catch {
    return null;
  }
}

export async function saveGardenEntry(
  input: Omit<GardenFrontmatter, "readingTime"> & { readingTime?: string },
  content: string
): Promise<GardenFrontmatter> {
  const safeSlug = sanitizeSlug(input.slug || input.title);
  if (!safeSlug) {
    throw new Error("Invalid slug.");
  }

  const readingTime = input.readingTime?.trim() || estimateReadingTime(content);
  const frontmatter: GardenFrontmatter = {
    title: input.title.trim(),
    slug: safeSlug,
    date: input.date.trim(),
    kind: asGardenKind(input.kind),
    tags: input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
    summary: input.summary.trim(),
    readingTime,
  };

  const serialized = matter.stringify(content.trimStart(), {
    title: frontmatter.title,
    slug: frontmatter.slug,
    date: frontmatter.date,
    kind: frontmatter.kind,
    tags: frontmatter.tags,
    summary: frontmatter.summary,
    readingTime: frontmatter.readingTime,
  });

  await fs.mkdir(GARDEN_PATH, { recursive: true });
  await fs.writeFile(path.join(GARDEN_PATH, `${safeSlug}.mdx`), serialized, "utf-8");
  return frontmatter;
}

export async function deleteGardenEntry(slug: string): Promise<boolean> {
  const safe = sanitizeSlug(slug);
  if (!safe) return false;
  try {
    await fs.unlink(path.join(GARDEN_PATH, `${safe}.mdx`));
    return true;
  } catch {
    return false;
  }
}
