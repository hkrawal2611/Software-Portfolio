import fs from "node:fs/promises";
import path from "node:path";
import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();

  let pdfBuffer: Buffer | null = null;

  try {
    pdfBuffer = await fs.readFile(path.join(process.cwd(), "data", "resume.pdf"));
  } catch {
    try {
      pdfBuffer = await fs.readFile(path.join(process.cwd(), "public", "resume.pdf"));
    } catch {
      pdfBuffer = null;
    }
  }

  if (!pdfBuffer) {
    return NextResponse.json(
      {
        error: "Resume PDF not uploaded yet.",
        howToFix: "Upload your PDF inside /admin -> Profile & LinkedIn or place it at public/resume.pdf.",
      },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="Harsh-Raval-Resume.pdf"',
      "Cache-Control": "no-store",
    },
  });
}

