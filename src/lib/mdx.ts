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

function estimateReadingTime(content: string): string {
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
  try {
    const filePath = path.join(PROJECTS_PATH, `${slug}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    return {
      frontmatter: parseProjectFrontmatter(data as Record<string, unknown>, slug),
      content,
    };
  } catch {
    return null;
  }
}

export async function getPageMdx(
  slug: string
): Promise<{ frontmatter: PageFrontmatter; content: string } | null> {
  try {
    const filePath = path.join(PAGES_PATH, `${slug}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    const record = data as Record<string, unknown>;

    const frontmatter: PageFrontmatter = {
      ...record,
      title: asString(record.title, slug),
      slug: asString(record.slug, slug),
      lastUpdated: asOptionalString(record.lastUpdated),
      summary: asOptionalString(record.summary),
    };

    return { frontmatter, content };
  } catch {
    return null;
  }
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
  try {
    const filePath = path.join(GARDEN_PATH, `${slug}.mdx`);
    const source = await fs.readFile(filePath, "utf-8");
    const { data, content } = matter(source);
    return {
      frontmatter: parseGardenFrontmatter(data as Record<string, unknown>, slug, content),
      content,
    };
  } catch {
    return null;
  }
}
