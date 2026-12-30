/** Builds the panel the way it is published and looks inside. */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, beforeAll, expect, test } from "vitest";
import { sampleBusinesses, sampleReports, sampleStaff } from "../../src/data/sample/records";

let dir: string, code: string;
beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "avara-admin-"));
  await build({ mode: "production", logLevel: "error", build: { outDir: dir, emptyOutDir: true } });
  code = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(html|js|css)$/.test(f))
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
}, 60_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("contains nobody invented", () => {
  const names = [...sampleBusinesses(new Date()), ...sampleStaff(new Date()).slice(1)].map((x) => x.name),
    ids = sampleReports(new Date()).map((r) => r.id);
  for (const invented of [...names, ...ids, "@example.com", "Aarohi"]) expect(code).not.toContain(invented);
});
test("contains no key, and no way to reach the copy of the database on a developer's computer", () => {
  expect(code).not.toMatch(/AIza[\w-]{30,}/);
  expect(code).not.toContain("127.0.0.1");
  expect(code).not.toContain("demo-avara");
  expect(code).toContain("/__/firebase/init.json");
});
test("only talks to itself and to Firebase", () => {
  const { headers } = JSON.parse(readFileSync("firebase.json", "utf8")).hosting,
    policy: string = headers[0].headers.find((h: { key: string }) => h.key === "Content-Security-Policy").value,
    hosts = [...new Set(policy.match(/https:\/\/[\w.*-]+/g))];
  expect(hosts.filter((h) => !/\.(googleapis\.com|firebaseapp\.com)$|^https:\/\/apis\.google\.com$/.test(h))).toEqual(
    [],
  );
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain("unsafe-eval");
});
test("asks search engines to stay out, and loads its fonts and pictures from its own address", () => {
  expect(code).toContain('<meta name="robots" content="noindex, nofollow"');
  expect(code).not.toMatch(/fonts\.(googleapis|gstatic)\.com|unpkg\.com|jsdelivr\.net/);
});
