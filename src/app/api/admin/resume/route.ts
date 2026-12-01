import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readStoredProfileRaw, saveLiveProfile } from "@/lib/profile";

const MAX_RESUME_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing PDF file field." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_RESUME_BYTES) {
    return NextResponse.json(
      { error: "PDF file must be between 1 byte and 10 MB." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const header = buffer.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") {
    return NextResponse.json(
      { error: "Invalid file format: uploaded file is not a valid PDF." },
      { status: 400 }
    );
  }

  const dataDir = path.join(process.cwd(), "data");
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, "resume.pdf"), buffer);

  const currentProfile = await readStoredProfileRaw();
  currentProfile.identity.links.resume = "/api/resume";
  await saveLiveProfile(currentProfile);

  revalidateTag("profile", { expire: 0 });
  revalidatePath("/");

  return NextResponse.json({
    ok: true,
    resumeUrl: "/api/resume",
    bytes: file.size,
  });
}

