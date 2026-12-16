import assert from "node:assert/strict";
import test from "node:test";
import { checkMembership, sendMessage } from "../src/app/(with-header)/chat/[id]/chatAccess.ts";

const reply = (status, result) => async () => Response.json({ result }, { status });

test("membership loss stops reconnects while outages remain retryable", async () => {
  assert.equal(await checkMembership(reply(200), "7"), true);
  for (const status of [403, 404]) {
    assert.equal(await checkMembership(reply(status), "7"), false);
  }
  await assert.rejects(checkMembership(reply(503), "7"));
});

test("clear drafts only on confirmation from the requested team", async () => {
  assert.equal(await sendMessage(reply(200, { teamId: 7, id: "saved" }), "7", "hello"), "confirmed");
  assert.equal(await sendMessage(reply(403), "7", "hello"), "revoked");
  for (const request of [reply(500), reply(200), reply(200, { teamId: 8, id: "wrong" })]) {
    await assert.rejects(sendMessage(request, "7", "hello"));
  }
});

test("an uncertain delivery is never retried automatically", async () => {
  let calls = 0;
  await assert.rejects(sendMessage(async () => {
    calls++;
    throw new Error("offline");
  }, "7", "hello"));
  assert.equal(calls, 1);
});
