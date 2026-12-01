import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteProjectMdx,
  getAllProjects,
  getPageMdx,
  sanitizeSlug,
  savePageMdx,
  saveProjectMdx,
} from "@/lib/mdx";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [nowPage, usesPage, projects] = await Promise.all([
    getPageMdx("now"),
    getPageMdx("uses"),
    getAllProjects(),
  ]);

  return NextResponse.json({
    pages: {
      now: nowPage,
      uses: usesPage,
    },
    projects,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const targetType = record.targetType;

  if (targetType === "page") {
    const slug = typeof record.slug === "string" ? sanitizeSlug(record.slug) : "";
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const lastUpdated =
      typeof record.lastUpdated === "string" ? record.lastUpdated.trim() : "2026-11";
    const summary = typeof record.summary === "string" ? record.summary.trim() : "";
    const content = typeof record.content === "string" ? record.content : "";

    if ((slug !== "now" && slug !== "uses") || !title || !content.trim()) {
      return NextResponse.json({ error: "Invalid page payload." }, { status: 400 });
    }

    await savePageMdx(slug, { title, lastUpdated, summary }, content);
    revalidateTag("pages", { expire: 0 });
    revalidateTag(`page-${slug}`, { expire: 0 });
    revalidatePath(`/${slug}`);

    return NextResponse.json({ ok: true });
  }

  if (targetType === "project") {
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const slug = sanitizeSlug(typeof record.slug === "string" ? record.slug : title);
    const date = typeof record.date === "string" ? record.date.trim() : "";
    const status = typeof record.status === "string" ? record.status.trim() : "Active";
    const summary = typeof record.summary === "string" ? record.summary.trim() : "";
    const recruiterImpact =
      typeof record.recruiterImpact === "string" ? record.recruiterImpact.trim() : summary;
    const architectureNote =
      typeof record.architectureNote === "string" ? record.architectureNote.trim() : "";
    const content = typeof record.content === "string" ? record.content : "";
    const metrics = Array.isArray(record.metrics)
      ? record.metrics.filter((m): m is string => typeof m === "string" && m.trim().length > 0)
      : [];
    const stack = Array.isArray(record.stack)
      ? record.stack.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      : [];
    const repoUrl =
      typeof record.repoUrl === "string" && record.repoUrl.trim().length > 0
        ? record.repoUrl.trim()
        : undefined;
    const liveUrl =
      typeof record.liveUrl === "string" && record.liveUrl.trim().length > 0
        ? record.liveUrl.trim()
        : undefined;

    if (!title || !slug || !content.trim()) {
      return NextResponse.json(
        { error: "Project title, slug, and content are required." },
        { status: 400 }
      );
    }

    const frontmatter = await saveProjectMdx(
      {
        title,
        slug,
        date,
        featured: Boolean(record.featured ?? true),
        status,
        summary,
        recruiterImpact,
        architectureNote,
        metrics,
        stack,
        repoUrl,
        liveUrl,
      },
      content
    );

    revalidateTag("projects", { expire: 0 });
    revalidateTag(`project-${slug}`, { expire: 0 });
    revalidatePath("/");
    revalidatePath(`/projects/${slug}`);

    return NextResponse.json({ ok: true, frontmatter });
  }

  return NextResponse.json({ error: "Unsupported targetType." }, { status: 400 });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = sanitizeSlug(searchParams.get("slug") ?? "");
  if (!slug) {
    return NextResponse.json({ error: "Slug required." }, { status: 400 });
  }

  const deleted = await deleteProjectMdx(slug);
  if (!deleted) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  revalidateTag("projects", { expire: 0 });
  revalidateTag(`project-${slug}`, { expire: 0 });
  revalidatePath("/");
  revalidatePath(`/projects/${slug}`);

  return NextResponse.json({ ok: true });
}

