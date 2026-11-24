const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function parseIsoDateParts(iso: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return iso;
  const epochMs = Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays);
  const dt = new Date(epochMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function enumerateDateRange(startIso: string, endIso: string): string[] {
  const startParts = parseIsoDateParts(startIso);
  const endParts = parseIsoDateParts(endIso);
  if (!startParts || !endParts) return [];

  const startMs = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
  const endMs = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);
  if (endMs < startMs) return [];

  const dates: string[] = [];
  const totalDays = Math.min(400, Math.round((endMs - startMs) / 86_400_000) + 1);
  for (let i = 0; i < totalDays; i++) {
    dates.push(addDaysIso(startIso, i));
  }
  return dates;
}

export function getUtcDayOfWeek(iso: string): number {
  const parts = parseIsoDateParts(iso);
  if (!parts) return 0;
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay();
}

export function formatReadableUtcDate(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return iso;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const weekday = WEEKDAYS[dt.getUTCDay()];
  const month = MONTHS[dt.getUTCMonth()];
  const day = String(parts[2]).padStart(2, "0");
  return `${weekday}, ${month} ${day}, ${parts[0]}`;
}

export interface CalendarWeek {
  days: Array<string | null>;
}

export interface MonthLabel {
  label: string;
  weekIndex: number;
}

export function buildCalendarMatrix(
  rangeStart: string,
  rangeEnd: string
): { weeks: CalendarWeek[]; monthLabels: MonthLabel[] } {
  const dates = enumerateDateRange(rangeStart, rangeEnd);
  if (dates.length === 0) {
    return { weeks: [], monthLabels: [] };
  }

  const startDow = getUtcDayOfWeek(dates[0]);
  const cells: Array<string | null> = Array.from({ length: startDow }, () => null);
  for (const date of dates) {
    cells.push(date);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: CalendarWeek[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push({ days: cells.slice(i, i + 7) });
  }

  const monthLabels: MonthLabel[] = [];
  let lastMonth = -1;

  weeks.forEach((week, weekIndex) => {
    // Check first valid date in the week or the 1st of a month inside the week
    const firstOfMonth = week.days.find((d) => d !== null && d.endsWith("-01"));
    const sampleDate = firstOfMonth ?? week.days.find((d) => d !== null);
    if (!sampleDate) return;

    const parts = parseIsoDateParts(sampleDate);
    if (!parts) return;
    const monthIdx = parts[1] - 1;

    if (monthIdx !== lastMonth) {
      // Avoid crowding two month labels within 2 columns at the start edge
      const prev = monthLabels[monthLabels.length - 1];
      if (prev && weekIndex - prev.weekIndex < 3) {
        if (firstOfMonth) {
          monthLabels[monthLabels.length - 1] = { label: MONTHS[monthIdx], weekIndex };
          lastMonth = monthIdx;
        }
      } else {
        monthLabels.push({ label: MONTHS[monthIdx], weekIndex });
        lastMonth = monthIdx;
      }
    }
  });

  return { weeks, monthLabels };
}

