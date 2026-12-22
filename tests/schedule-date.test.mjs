import assert from "node:assert/strict";
import test from "node:test";
import { millisecondsUntilScheduleDay, scheduleDateTime, scheduleLabel, scheduleNow, schedulePeriod, validScheduleRange } from "../src/utils/scheduleDate.ts";
import { gridDay, gridDraft, gridInstant, gridLocalizer, headerDay } from "../src/utils/scheduleGrid.ts";
import { getSlotMetrics } from "react-big-calendar/lib/utils/TimeSlots.js";

test("the Seoul week keeps all slots and their positions through device DST", () => {
  const previous = process.env.TZ;
  try {
    for (const tz of ["America/New_York", "Asia/Seoul", "Europe/Berlin", "Pacific/Auckland"]) {
      process.env.TZ = tz;
      for (const day of ["2027-03-14", "2027-03-28", "2027-11-07", "2027-09-26"]) {
        const min = gridInstant(day + "T00:00:00");
        const max = gridInstant(day + "T23:59:59");
        const start = gridInstant(day + "T02:30:00");
        const end = gridInstant(day + "T03:15:00");
        const metrics = getSlotMetrics({ min, max, step: 30, timeslots: 2, localizer: gridLocalizer });
        assert.equal(metrics.groups.length, 24);
        assert.equal(+metrics.groups[2][1], +start);
        assert.equal(metrics.getRange(start, end).start, 150);
        assert.equal(metrics.getRange(start, end).end, 195);
        assert.equal(gridLocalizer.format(start, "HH:mm"), "02:30");
        assert.equal(+gridDay(headerDay(start)), +min);
        assert.equal(gridDraft(headerDay(start), "week", { start, end }).start, day + "T02:30:00");
        assert.equal(gridDraft(headerDay(start), "month", { start, end }).start, day + "T09:00:00");
      }
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("the first days of the new year can still belong to the previous ISO week-year", () => {
  assert.equal(schedulePeriod(new Date(2027, 0, 1), "week"), "year=2026&week=53");
  assert.equal(schedulePeriod(new Date(2027, 0, 4), "week"), "year=2027&week=1");
  assert.equal(schedulePeriod(new Date(2027, 0, 1), "month"), "year=2027&month=1");
});

test("the schedule day rolls over at midnight in Seoul", () => {
  const before = new Date("2026-12-31T14:59:59Z");
  const after = new Date("2026-12-31T15:00:00Z");
  assert.equal(scheduleNow(before).getDate(), 31);
  assert.equal(scheduleNow(after).getDate(), 1);
  assert.equal(millisecondsUntilScheduleDay(before), 1000);
  assert.equal(millisecondsUntilScheduleDay(after), 86_400_000);
});

test("editing the date and time keeps both minute selection and existing seconds", () => {
  const date = "2027-01-04";
  assert.equal(scheduleDateTime(date, "09:30"), "2027-01-04T09:30:00");
  assert.equal(scheduleDateTime(date, "09:30", "2027-01-04T09:30:23"), "2027-01-04T09:30:23");
  assert.equal(scheduleDateTime(date, "09:45", "2027-01-04T09:30:23"), "2027-01-04T09:45:00");
});

test("a Seoul time in the browser's spring DST gap survives editing", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    const original = "2027-03-14T02:30:21.123456";
    assert.equal(scheduleLabel(original), "3/14 02:30");
    assert.equal(scheduleLabel(original, false), "02:30");
    const start = scheduleDateTime("2027-03-14", "02:30", original);
    assert.equal(start, original);
    assert.ok(validScheduleRange(start, "2027-03-14T03:15:00"));
    assert.ok(!validScheduleRange("2027-03-14T03:15:00", start));
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("the editor accepts midnight rollover and rejects equal or missing times", () => {
  assert.ok(validScheduleRange("2026-12-31T23:59:59", "2027-01-01T00:00:00"));
  assert.ok(!validScheduleRange("2027-01-01T00:00:00", "2027-01-01T00:00:00"));
  assert.ok(!validScheduleRange("", "2027-01-01T00:00:00"));
});
