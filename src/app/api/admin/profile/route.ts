import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { mergeIncomingProfile, readStoredProfileRaw, saveLiveProfile } from "@/lib/profile";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await readStoredProfileRaw();
  return NextResponse.json({ profile: data });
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

  const current = await readStoredProfileRaw();
  const nextProfile = mergeIncomingProfile(body, current);
  if (!nextProfile) {
    return NextResponse.json({ error: "Missing or invalid profile payload." }, { status: 400 });
  }

  await saveLiveProfile(nextProfile);
  revalidateTag("profile", { expire: 0 });
  revalidatePath("/");

  return NextResponse.json({ ok: true, profile: nextProfile });
}

