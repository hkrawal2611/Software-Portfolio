import { profile } from "@/data/profile";
import { getActivityDataset } from "@/lib/activity";
import { enumerateDateRange } from "@/lib/date";
import { TelemetryBar } from "./TelemetryBar";

export async function AmbientTelemetryBar() {
  "use cache";
  const dataset = await getActivityDataset();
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
    ? `${profile.identity.availability} · Focus: ${latestFocus}`
    : profile.identity.availability;

  return <TelemetryBar focusText={focusText} />;
}

