import assert from "node:assert/strict";
import test from "node:test";
import { groupRouteDestination, groupSectionTitles } from "../src/app/lib/groupRoutes.ts";

test("all group sections show their empty route for an obsolete group ID", () => {
  for (const section of Object.keys(groupSectionTitles)) {
    assert.equal(groupRouteDestination(`/${section}`, [], 99), null);
    assert.equal(groupRouteDestination(`/${section}/99`, [], 99), `/${section}`);
  }
  assert.equal(groupRouteDestination("/setting/99/notify", [], 99), "/setting");
});

test("only current memberships are used for selected and bookmarked groups", () => {
  assert.equal(groupRouteDestination("/files", [1, 2], 2), "/files/2");
  assert.equal(groupRouteDestination("/calendars", [1, 2], 88), "/calendars/1");
  assert.equal(groupRouteDestination("/chat/88", [1, 2], 2), "/chat/2");
  assert.equal(groupRouteDestination("/setting/1/user-manage", [1, 2], 2), null);
});

test("personal profile and group creation remain accessible without a membership", () => {
  for (const page of ["profile", "group-create"]) {
    assert.equal(groupRouteDestination(`/setting/${page}`, [], 99), null);
    assert.equal(groupRouteDestination(`/setting/99/${page}`, [], 99), `/setting/${page}`);
  }
});
