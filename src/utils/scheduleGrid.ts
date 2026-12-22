import { DateTime } from "luxon";
import { luxonLocalizer } from "react-big-calendar";

const zone = "Asia/Seoul";
const inSeoul = (date: Date) => DateTime.fromJSDate(date, { zone });

// Scope the zone to this calendar. Changing Luxon's global default would
// also change unrelated screens and server-rendered requests.
export const gridLocalizer = Object.assign(luxonLocalizer({
  fromJSDate: inSeoul,
  local: () => DateTime.now().setZone(zone),
  min: DateTime.min,
  max: DateTime.max,
}, { firstDayOfWeek: 1 }), {
  // The library defaults use browser offsets. All grid dates and ranges
  // already use Seoul, with no DST or cross-zone day correction needed.
  getDstOffset: () => 0,
  getTimezoneOffset: (date: Date) => -inSeoul(date).offset,
  segmentOffset: 0,
});

export function gridInstant(value: string) {
  return DateTime.fromISO(value, { zone }).toJSDate();
}

// The header uses local date fields, while grid cells represent instants.
export function gridDay(date: Date) {
  return DateTime.fromObject({
    year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
  }, { zone }).toJSDate();
}

export function headerDay(date: Date) {
  const day = inSeoul(date);
  return new Date(day.year, day.month - 1, day.day, 12);
}

export function gridDraft(date: Date, view: "week" | "month", selection?: { start: Date; end: Date }) {
  const start = inSeoul(selection?.start ?? gridDay(date));
  const end = selection && inSeoul(selection.end);
  const timed = view === "week" && end && !(start.equals(start.startOf("day")) && end.equals(end.startOf("day")));
  const from = timed ? start : start.startOf("day").plus({ hours: 9 });
  const to = timed && end && end > from ? end : from.plus({ hours: 1 });
  const pattern = "yyyy-MM-dd'T'HH:mm:00";
  return { start: from.toFormat(pattern), end: to.toFormat(pattern) };
}
