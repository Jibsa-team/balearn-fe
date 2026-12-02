import assert from "node:assert/strict";
import test from "node:test";
import { readJoinGroupResponse } from "../src/components/modal/joinGroupResponse.ts";

test("successful join returns the dashboard's team ID", async () => {
  const response = Response.json({ responseCode: "SUCCESS", result: { teamId: 12 } });
  assert.deepEqual(await readJoinGroupResponse(response), { ok: true, teamId: 12 });
});

test("invalid or expired invite prompts the user to request a new code", async () => {
  const response = Response.json({ responseCode: "TU005" }, { status: 403 });
  const result = await readJoinGroupResponse(response);
  assert.equal(result.ok, false);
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
    assert.match(result.message, /다시 시도/);
  }
});
