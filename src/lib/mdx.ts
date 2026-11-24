import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";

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

const PROJECTS_PATH = path.join(process.cwd(), "content", "projects");
const PAGES_PATH = path.join(process.cwd(), "content", "pages");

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

        const frontmatter: ProjectFrontmatter = {
          title: (data.title as string) || slug,
          slug: (data.slug as string) || slug,
          date: (data.date as string) || "",
          featured: Boolean(data.featured),
          status: (data.status as string) || "Active",
          summary: (data.summary as string) || "",
          recruiterImpact: (data.recruiterImpact as string) || "",
          architectureNote: (data.architectureNote as string) || "",
          metrics: Array.isArray(data.metrics) ? (data.metrics as string[]) : [],
          stack: Array.isArray(data.stack) ? (data.stack as string[]) : [],
          repoUrl: data.repoUrl as string | undefined,
          liveUrl: data.liveUrl as string | undefined,
        };

        return { frontmatter, content };
      })
    );

    // Sort by date descending
    return projects.sort((a, b) => (a.frontmatter.date < b.frontmatter.date ? 1 : -1));
  } catch {
    // If directory doesn't exist yet, return empty list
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

    const frontmatter: ProjectFrontmatter = {
      title: (data.title as string) || slug,
      slug: (data.slug as string) || slug,
      date: (data.date as string) || "",
      featured: Boolean(data.featured),
      status: (data.status as string) || "Active",
      summary: (data.summary as string) || "",
      recruiterImpact: (data.recruiterImpact as string) || "",
      architectureNote: (data.architectureNote as string) || "",
      metrics: Array.isArray(data.metrics) ? (data.metrics as string[]) : [],
      stack: Array.isArray(data.stack) ? (data.stack as string[]) : [],
      repoUrl: data.repoUrl as string | undefined,
      liveUrl: data.liveUrl as string | undefined,
    };

    return { frontmatter, content };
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

    const frontmatter: PageFrontmatter = {
      title: (data.title as string) || slug,
      slug: (data.slug as string) || slug,
      lastUpdated: data.lastUpdated as string | undefined,
      summary: data.summary as string | undefined,
      ...data,
    };

    return { frontmatter, content };
  } catch {
    return null;
  }
}
