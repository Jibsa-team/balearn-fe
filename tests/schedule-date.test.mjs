import assert from "node:assert/strict";
import test from "node:test";
import { millisecondsUntilScheduleDay, scheduleDateTime, scheduleLabel, scheduleNow, schedulePeriod, validScheduleRange } from "../src/utils/scheduleDate.ts";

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
