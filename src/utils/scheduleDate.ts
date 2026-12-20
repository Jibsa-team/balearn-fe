import { addDays, format, getISOWeek, getISOWeekYear } from "date-fns";

const seoulDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// The API stores Seoul wall-clock times without offsets. Calendar dates carry
// those fields in browser-local time so the grid renders the same clock value.
export function scheduleNow(now = new Date()): Date {
  const parts = Object.fromEntries(seoulDateTime.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

export function parseScheduleDateTime(value: string): Date {
  return new Date(value);
}

export function schedulePeriod(date: Date, view: "week" | "month") {
  return view === "week"
    ? `year=${getISOWeekYear(date)}&week=${getISOWeek(date)}`
    : `year=${date.getFullYear()}&month=${date.getMonth() + 1}`;
}

// API LocalDateTime fields are already in Seoul time. A browser-local Date
// would silently move a time that falls in the viewer's daylight-saving gap.
export function scheduleLabel(value: string, includeDate = true) {
  const time = value.slice(11, 16);
  return includeDate ? `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))} ${time}` : time;
}

export function scheduleDateTime(date: string, time: string, original?: string): string {
  const localMinute = `${date}T${time}`;
  return original?.slice(0, 16) === localMinute ? original : `${localMinute}:00`;
}

export function validScheduleRange(start: string, end: string): boolean {
  return Date.parse(start + "+09:00") < Date.parse(end + "+09:00");
}

export function millisecondsUntilScheduleDay(now = new Date()): number {
  const tomorrow = format(addDays(scheduleNow(now), 1), "yyyy-MM-dd");
  return Date.parse(`${tomorrow}T00:00:00+09:00`) - now.getTime();
}
