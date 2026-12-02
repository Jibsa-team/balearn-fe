import assert from "node:assert/strict";
import test from "node:test";
import { readJoinGroupResponse } from "../src/components/modal/joinGroupResponse.ts";
import { invitePath, parseInviteCode, parseInviteInput } from "../src/app/lib/inviteCode.ts";

test("invite codes accept six ASCII letters and numbers and are normalized", () => {
  assert.equal(parseInviteCode(" a1b2c3\n"), "A1B2C3");
  for (const value of ["", "a1b2c", "abcdefg", "Ab-234", "ＡB1234"]) {
    assert.equal(parseInviteCode(value), null);
  }
});

test("the same code can be pasted as text or as an invite from this site", () => {
  const origin = "https://balearn.example";
  assert.equal(parseInviteInput("a1B2c3", origin), "A1B2C3");
  assert.equal(parseInviteInput(new URL(invitePath("A1B2C3"), origin).href, origin), "A1B2C3");
  assert.equal(parseInviteInput(origin + "/invite#a1b2c3", origin), "A1B2C3");
  assert.equal(parseInviteInput(origin + "/other#A1B2C3", origin), null);
  assert.equal(parseInviteInput("https://other.example/invite#A1B2C3", origin), null);
});

test("successful join returns the dashboard's team ID", async () => {
  const response = Response.json({ responseCode: "SUCCESS", result: { teamId: 12 } });
  assert.deepEqual(await readJoinGroupResponse(response), { ok: true, teamId: 12 });
});

test("invalid or expired invite prompts the user to request a new code", async () => {
  const response = Response.json({ responseCode: "TU005" }, { status: 403 });
  const result = await readJoinGroupResponse(response);
  assert.equal(result.ok, false);
  assert.equal(result.retryable, false);
  assert.match(result.message, /만료.*새 코드/);
});

test("an existing membership directs the user to the team list", async () => {
  const response = Response.json({ responseCode: "TU002" }, { status: 409 });
  const result = await readJoinGroupResponse(response);
  assert.equal(result.ok, false);
  assert.match(result.message, /이미 가입한 모임/);
});

test("incomplete success and non-JSON server errors have a safe fallback", async () => {
  for (const response of [
    Response.json({ responseCode: "SUCCESS" }),
    Response.json({ responseCode: "SUCCESS", result: { teamId: "12" } }),
    new Response("<h1>Bad Gateway</h1>", { status: 502 }),
  ]) {
    const result = await readJoinGroupResponse(response);
    assert.equal(result.ok, false);
    assert.equal(result.retryable, true);
    assert.match(result.message, /다시 시도/);
  }
});
