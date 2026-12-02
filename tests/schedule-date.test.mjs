import assert from "node:assert/strict";
import test from "node:test";
import { millisecondsUntilScheduleDay, scheduleDateTime, scheduleNow, schedulePeriod } from "../src/utils/scheduleDate.ts";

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
  const date = new Date(2027, 0, 4);
  assert.equal(scheduleDateTime(date, "09:30"), "2027-01-04T09:30:00");
  assert.equal(scheduleDateTime(date, "09:30", "2027-01-04T09:30:23"), "2027-01-04T09:30:23");
  assert.equal(scheduleDateTime(date, "09:45", "2027-01-04T09:30:23"), "2027-01-04T09:45:00");
});
