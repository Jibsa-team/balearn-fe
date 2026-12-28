import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { isAccessTokenFresh } from "../src/app/lib/isAccessTokenFresh.ts";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../src/app/lib/fetchWithAuth.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
});

const api = "https://api.example.test";
const protectedUrl = api + "/resource";
const renewalUrl = api + "/api/auth/reissue";
const freshToken = (suffix) =>
  "header." + Buffer.from(JSON.stringify({ exp: 4102444800 })).toString("base64url") + "." + suffix;
const renewedToken = freshToken("renewed");
const renewed = () => Response.json({ result: { accessToken: renewedToken, expirationTime: 3600 } });

function loadSession(initialToken, fetch) {
  let accessToken = initialToken;
  const redirects = [];
  const state = {
    get accessToken() { return accessToken; },
    clearSession() { accessToken = ""; },
    setAccessToken(token) { accessToken = token; },
  };
  const exports = {};
  const imports = {
    "@/store/useAuthStore": { getState: () => state },
    "./isAccessTokenFresh": { isAccessTokenFresh },
  };
  runInNewContext(outputText, {
    exports,
    require(name) {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
    Headers, URL, fetch,
    process: { env: { NEXT_PUBLIC_API_URL: api } },
    window: { location: {
      pathname: "/dashboard",
      origin: "https://app.example.test",
      replace: (url) => redirects.push(url.pathname),
    } },
  }, { filename: "fetchWithAuth.ts" });
  return { ...exports, state, redirects };
}

test("concurrent requests in one tab share one cookie-backed renewal", async () => {
  let renewals = 0;
  const session = loadSession("", async (url, options) => {
    assert.equal(options.credentials, "include");
    if (url === renewalUrl) {
      renewals++;
      assert.equal(options.method, "POST");
      return renewed();
    }
    assert.equal(url, protectedUrl);
    assert.equal(options.headers.get("Authorization"), `Bearer ${renewedToken}`);
    return new Response(null, { status: 204 });
  });
  const responses = await Promise.all([session.fetchWithAuth(protectedUrl), session.fetchWithAuth(protectedUrl)]);
  assert.deepEqual(responses.map((response) => response.status), [204, 204]);
  assert.equal(renewals, 1);
});

test("a 401 renews and retries once, while 403 preserves the session", async () => {
  const originalToken = freshToken("original");
  const requests = [];
  const session = loadSession(originalToken, async (url, options) => {
    if (url === renewalUrl) return renewed();
    requests.push(options.headers.get("Authorization"));
    return new Response(null, { status: requests.length === 1 ? 401 : 403 });
  });
  assert.equal((await session.fetchWithAuth(protectedUrl)).status, 403);
  assert.deepEqual(requests, [`Bearer ${originalToken}`, `Bearer ${renewedToken}`]);
  assert.equal(session.state.accessToken, renewedToken);
  assert.deepEqual(session.redirects, []);
});

for (const [status, responseCode] of [[401, "UNAUTHORIZED"], [400, "TOKEN_400"]]) {
  test(`renewal rejection ${status} ${responseCode} clears the session`, async () => {
    const session = loadSession("expired", async (url) => {
      assert.equal(url, renewalUrl);
      return Response.json({ responseCode }, { status });
    });
    await assert.rejects(session.fetchWithAuth(protectedUrl), (error) => error instanceof session.AuthSessionExpiredError);
    assert.equal(session.state.accessToken, "");
    assert.deepEqual(session.redirects, ["/"]);
  });
}

test("renewal completed after logout cannot restore the session", async () => {
  const response = Promise.withResolvers();
  const session = loadSession("expired", async (url) => {
    assert.equal(url, renewalUrl);
    return response.promise;
  });
  const request = session.fetchWithAuth(protectedUrl);
  session.state.clearSession();
  response.resolve(renewed());
  await assert.rejects(request, (error) => error instanceof session.AuthSessionExpiredError);
  assert.equal(session.state.accessToken, "");
});
