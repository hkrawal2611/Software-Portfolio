import { cacheLife, cacheTag } from "next/cache";
import { getLiveProfile } from "@/lib/profile";
import { getActivityDataset } from "@/lib/activity";
import { enumerateDateRange } from "@/lib/date";
import { Footer } from "./Footer";
import { TerminalDrawer } from "./TerminalDrawer";
import { TelemetryBar } from "./TelemetryBar";
import { ConsoleEasterEgg } from "./ConsoleEasterEgg";

interface LiveChromeProps {
  children: React.ReactNode;
}

async function CachedFooterAndChrome() {
  "use cache";
  cacheTag("profile", "activity");
  cacheLife("minutes");

  const [liveProfile, dataset] = await Promise.all([
    getLiveProfile(),
    getActivityDataset(),
  ]);
  const orderedDates = enumerateDateRange(dataset.rangeStart, dataset.rangeEnd);

  let latestFocus: string | undefined;
  for (let i = orderedDates.length - 1; i >= 0; i--) {
    const day = dataset.days[orderedDates[i]];
    if (day?.focus) {
      latestFocus = day.focus;
      break;
    }
  }

  const focusText = latestFocus
    ? `${liveProfile.identity.availability} · Focus: ${latestFocus}`
    : liveProfile.identity.availability;

  return (
    <>
      <Footer name={liveProfile.identity.name} links={liveProfile.identity.links} />
      <TerminalDrawer profileData={liveProfile} />
      <TelemetryBar focusText={focusText} />
      <ConsoleEasterEgg profileData={liveProfile} />
    </>
  );
}

export function LiveChrome({ children }: LiveChromeProps) {
  return (
    <>
      <main className="flex-1">{children}</main>
      <CachedFooterAndChrome />
    </>
  );
}

