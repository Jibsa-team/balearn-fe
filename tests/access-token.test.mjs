import assert from "node:assert/strict";
import test from "node:test";
import { isAccessTokenFresh } from "../src/app/lib/isAccessTokenFresh.ts";

const makeToken = (payload) => "header." + Buffer.from(JSON.stringify(payload)).toString("base64url") + ".signature";

test("an access token is refreshed shortly before the JWT's actual expiry", () => {
  const token = makeToken({ exp: 100 });
  assert.equal(isAccessTokenFresh(token, 89_999), true);
  assert.equal(isAccessTokenFresh(token, 90_000), false);
  assert.equal(isAccessTokenFresh(token, 100_001), false);
});

test("missing or unreadable expiration requires renewal", () => {
  for (const token of ["", "bad.token", makeToken({}), makeToken({ exp: "100" })]) {
    assert.equal(isAccessTokenFresh(token, 10_000), false);
  }
});
