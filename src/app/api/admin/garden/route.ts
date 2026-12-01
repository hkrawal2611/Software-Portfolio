import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteGardenEntry,
  getAllGardenEntries,
  sanitizeSlug,
  saveGardenEntry,
} from "@/lib/mdx";
import type { GardenKind } from "@/types/activity";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entries = await getAllGardenEntries();
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title.trim() : "";
  const rawSlug = typeof record.slug === "string" ? record.slug : title;
  const date = typeof record.date === "string" ? record.date.trim() : "";
  const rawKind = record.kind;
  const kind: GardenKind =
    rawKind === "til" || rawKind === "postmortem" || rawKind === "note" ? rawKind : "note";
  const summary = typeof record.summary === "string" ? record.summary.trim() : "";
  const content = typeof record.content === "string" ? record.content : "";
  const tags = Array.isArray(record.tags)
    ? record.tags.filter((t): t is string => typeof t === "string")
    : [];

  if (!title || !date || !content.trim()) {
    return NextResponse.json(
      { error: "Title, date (YYYY-MM-DD), and MDX content are required." },
      { status: 400 }
    );
  }

  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return NextResponse.json({ error: "Valid slug is required." }, { status: 400 });
  }

  const frontmatter = await saveGardenEntry(
    {
      title,
      slug,
      date,
      kind,
      tags,
      summary,
    },
    content
  );

  revalidateTag("garden", { expire: 0 });
  revalidateTag(`garden-${slug}`, { expire: 0 });
  revalidateTag("activity", { expire: 0 });
  revalidatePath("/garden");
  revalidatePath(`/garden/${slug}`);
  revalidatePath("/activity");

  return NextResponse.json({ ok: true, frontmatter });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") ?? "";
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    return NextResponse.json({ error: "Slug parameter required." }, { status: 400 });
  }

  const deleted = await deleteGardenEntry(safeSlug);
  if (!deleted) {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }

  revalidateTag("garden", { expire: 0 });
  revalidateTag(`garden-${safeSlug}`, { expire: 0 });
  revalidateTag("activity", { expire: 0 });
  revalidatePath("/garden");
  revalidatePath(`/garden/${safeSlug}`);
  revalidatePath("/activity");

  return NextResponse.json({ ok: true });
}

