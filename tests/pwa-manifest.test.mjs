import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const pluginRequire = createRequire(require.resolve("@ducanh2912/next-pwa"));
const { getManifest } = pluginRequire("workbox-build");

test("Workbox includes the bundle and excludes ignored files under a braced path", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "balearn-{qa,build}-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, "app.js"), "app");
  await writeFile(join(root, "mockServiceWorker.js"), "mock");
  await writeFile(join(root, "app.js.map"), "map");
  const { manifestEntries, warnings } = await getManifest({
    globDirectory: root,
    globPatterns: ["**/*.js"],
    globIgnores: ["**/mockServiceWorker.js"],
  });
  assert.deepEqual(warnings, []);
  assert.deepEqual(manifestEntries.map(({ url }) => url), ["app.js"]);
});
