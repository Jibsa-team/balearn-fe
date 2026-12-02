import assert from "node:assert/strict";
import test from "node:test";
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
