import assert from "node:assert/strict";
import test from "node:test";
import { canContinue, historyQuery, nextCursor } from "../src/app/(with-header)/chat/[id]/chatHistory.ts";
import { chatMessageKey } from "../src/app/(with-header)/chat/[id]/chatMessageKey.ts";

const legacy = {
  id: "0",
  teamId: 1,
  sender: { id: 2 },
  createdAt: "2026-12-02T09:00:00.000001",
  type: "TALK",
  message: "hello",
};

test("different legacy messages have different keys, including at the same timestamp", () => {
  assert.notEqual(chatMessageKey(legacy), chatMessageKey({ ...legacy, message: "another message" }));
  assert.notEqual(chatMessageKey(legacy), chatMessageKey({ ...legacy, sender: { id: 3 } }));
});

test("legacy messages deduplicate across server versions and new ids stay distinct", () => {
  assert.equal(chatMessageKey(legacy), chatMessageKey({ ...legacy, id: "legacy-normalized" }));
  assert.notEqual(chatMessageKey({ ...legacy, id: "one" }), chatMessageKey({ ...legacy, id: "two" }));
});

test("history and recovery advance on equal timestamps with different ids", () => {
  const cursor = legacy.createdAt;
  const previous = { cursor, cursorId: "b" };
  const next = nextCursor({ contents: [legacy], cursor, cursorId: "a" });
  assert.equal(historyQuery(50, next).get("cursorId"), "a");
  assert.ok(canContinue(previous, next, "2026-12-02T09:00:00.000009"));
  assert.ok(!canContinue(next, next, cursor));
  assert.ok(!canContinue(previous, next, "2026-12-02T09:00:00.001"));
});

test("timestamp-only servers and empty history remain supported", () => {
  const query = historyQuery(50, nextCursor({ contents: [legacy] }));
  assert.equal(query.get("cursor"), legacy.createdAt);
  assert.ok(!query.has("cursorId"));
  assert.equal(nextCursor({ contents: [] }), undefined);
});
