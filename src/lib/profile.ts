import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import {
  profile as defaultProfile,
  type ExperienceEntry,
  type LinkedInHighlight,
  type ProfileData,
  type TechRadarItem,
  type TechRadarStatus,
} from "@/data/profile";

const DATA_PROFILE_PATH = path.join(process.cwd(), "data", "profile.json");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

export function sanitizeExperienceEntries(raw: unknown): ExperienceEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((item) => ({
      title: asString(item.title, "").trim(),
      organization: asString(item.organization, "").trim(),
      period: asString(item.period, "").trim(),
      recruiterBullets: asStringArray(item.recruiterBullets),
      engineerBullets: asStringArray(item.engineerBullets),
    }))
    .filter((item) => item.title.length > 0 || item.organization.length > 0);
}

export function sanitizeLinkedInHighlights(raw: unknown): LinkedInHighlight[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((item, idx) => ({
      id: asString(item.id, `li-${idx}`),
      date: asString(item.date, "").trim(),
      title: asString(item.title, "").trim(),
      summary: asString(item.summary, "").trim(),
      url: asString(item.url, "").trim(),
    }))
    .filter((item) => item.title.length > 0);
}

export function sanitizeTechRadar(raw: unknown): TechRadarItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map((item) => {
      const rawStatus = item.status;
      const status: TechRadarStatus =
        rawStatus === "Adopt" || rawStatus === "Trial" || rawStatus === "Assess"
          ? rawStatus
          : "Assess";
      const rawCat = item.category;
      const category: TechRadarItem["category"] =
        rawCat === "Languages & Frameworks" ||
        rawCat === "Data & Systems" ||
        rawCat === "AI & Orchestration" ||
        rawCat === "Infra & DevOps"
          ? rawCat
          : "Languages & Frameworks";

      return {
        name: asString(item.name, "").trim(),
        category,
        status,
        note: asString(item.note, "").trim(),
      };
    })
    .filter((item) => item.name.length > 0);
}

function mergeIdentity(
  base: ProfileData["identity"],
  rawIdentity: Record<string, unknown>,
): ProfileData["identity"] {
  const handles = isRecord(rawIdentity.handles) ? rawIdentity.handles : {};
  const links = isRecord(rawIdentity.links) ? rawIdentity.links : {};

  return {
    name: asString(rawIdentity.name, base.name),
    role: asString(rawIdentity.role, base.role),
    recruiterPitch: asString(rawIdentity.recruiterPitch, base.recruiterPitch),
    engineerPitch: asString(rawIdentity.engineerPitch, base.engineerPitch),
    location: asString(rawIdentity.location, base.location),
    availability: asString(rawIdentity.availability, base.availability),
    handles: {
      githubUsername: asString(handles.githubUsername, base.handles.githubUsername),
      leetcodeUsername: asString(handles.leetcodeUsername, base.handles.leetcodeUsername),
    },
    links: {
      github: asString(links.github, base.links.github),
      linkedin: asString(links.linkedin, base.links.linkedin),
      email: asString(links.email, base.links.email),
      resume: asString(links.resume, base.links.resume),
    },
  };
}

export function mergeIncomingProfile(rawBody: unknown, current: ProfileData): ProfileData | null {
  if (!isRecord(rawBody) || !isRecord(rawBody.profile)) return null;
  const incoming = rawBody.profile;

  const identity = isRecord(incoming.identity)
    ? mergeIdentity(current.identity, incoming.identity)
    : current.identity;

  const experience = Array.isArray(incoming.experience)
    ? sanitizeExperienceEntries(incoming.experience)
    : current.experience;

  const linkedinHighlights = Array.isArray(incoming.linkedinHighlights)
    ? sanitizeLinkedInHighlights(incoming.linkedinHighlights)
    : current.linkedinHighlights;

  const sanitizedRadar = sanitizeTechRadar(incoming.techRadar);
  const techRadar = sanitizedRadar.length > 0 ? sanitizedRadar : current.techRadar;

  return {
    identity,
    experience,
    linkedinHighlights,
    techRadar,
  };
}

export async function readStoredProfileRaw(): Promise<ProfileData> {
  let merged: ProfileData = {
    identity: {
      ...defaultProfile.identity,
      handles: { ...defaultProfile.identity.handles },
      links: { ...defaultProfile.identity.links },
    },
    experience: [...defaultProfile.experience],
    linkedinHighlights: [...defaultProfile.linkedinHighlights],
    techRadar: [...defaultProfile.techRadar],
  };

  try {
    const raw = await fs.readFile(DATA_PROFILE_PATH, "utf-8");
    const parsed: unknown = JSON.parse(raw);

    if (isRecord(parsed)) {
      if (isRecord(parsed.identity)) {
        merged = {
          ...merged,
          identity: mergeIdentity(merged.identity, parsed.identity),
        };
      }

      if (Array.isArray(parsed.experience)) {
        merged.experience = sanitizeExperienceEntries(parsed.experience);
      }

      if (Array.isArray(parsed.linkedinHighlights)) {
        merged.linkedinHighlights = sanitizeLinkedInHighlights(parsed.linkedinHighlights);
      }

      const radar = sanitizeTechRadar(parsed.techRadar);
      if (radar.length > 0) {
        merged.techRadar = radar;
      }
    }
  } catch {
    // Use default profile if data/profile.json does not exist yet
  }

  // Env vars provide fallback handles and links if not explicitly customized in data/profile.json
  const envGh = process.env.GITHUB_USERNAME?.trim() ?? "";
  const envLc = process.env.LEETCODE_USERNAME?.trim() ?? "";
  const envLinkedin = process.env.LINKEDIN_URL?.trim() ?? "";
  const envEmail = process.env.CONTACT_EMAIL?.trim() ?? "";
  const envResume = process.env.RESUME_URL?.trim() ?? "";

  if (!merged.identity.handles.githubUsername && envGh) {
    merged.identity.handles.githubUsername = envGh;
  }
  if (!merged.identity.handles.leetcodeUsername && envLc) {
    merged.identity.handles.leetcodeUsername = envLc;
  }

  // Auto-derive GitHub profile URL if handle is set and link is still placeholder
  if (
    merged.identity.handles.githubUsername &&
    (merged.identity.links.github === "https://github.com" || !merged.identity.links.github)
  ) {
    merged.identity.links.github = `https://github.com/${merged.identity.handles.githubUsername}`;
  }

  if (
    envLinkedin &&
    (merged.identity.links.linkedin === "https://linkedin.com" || !merged.identity.links.linkedin)
  ) {
    merged.identity.links.linkedin = envLinkedin;
  }

  if (
    envEmail &&
    (merged.identity.links.email === "mailto:hello@harsh.dev" || !merged.identity.links.email)
  ) {
    merged.identity.links.email = envEmail.startsWith("mailto:") ? envEmail : `mailto:${envEmail}`;
  }

  if (
    envResume &&
    (merged.identity.links.resume === "/resume.pdf" || !merged.identity.links.resume)
  ) {
    merged.identity.links.resume = envResume;
  }

  return merged;
}

export async function getLiveProfile(): Promise<ProfileData> {
  "use cache";
  cacheTag("profile");
  cacheLife("minutes");
  return readStoredProfileRaw();
}

export async function saveLiveProfile(nextProfile: ProfileData): Promise<ProfileData> {
  await fs.mkdir(path.dirname(DATA_PROFILE_PATH), { recursive: true });
  await fs.writeFile(DATA_PROFILE_PATH, `${JSON.stringify(nextProfile, null, 2)}\n`, "utf-8");
  return nextProfile;
}
