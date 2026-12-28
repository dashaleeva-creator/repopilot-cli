import assert from "node:assert/strict";
import test from "node:test";
import { analyzeFiles } from "../src/analyzer.js";
import type { ScannedFile } from "../src/scanner.js";

function file(filePath: string, content: string): ScannedFile {
  const lineCount = content.length === 0
    ? 0
    : content.split(/\r\n|\r|\n/).length - (/(?:\r\n|\r|\n)$/.test(content) ? 1 : 0);
  return { path: filePath, content, lineCount, size: Buffer.byteLength(content) };
}

test("detects common hardcoded secret patterns without exposing values", () => {
  const analysis = analyzeFiles("repo", [
    file("src/config.ts", [
      'const apiKey = "supersecretvalue123";',
      'const aws = "AKIA1234567890ABCDEF";',
      "-----BEGIN PRIVATE KEY-----",
    ].join("\n")),
  ]);

  assert.equal(analysis.secrets.length, 3);
  assert.deepEqual(analysis.secrets.map(({ line, kind }) => ({ line, kind })), [
    { line: 1, kind: "credential assignment" },
    { line: 2, kind: "AWS access key" },
    { line: 3, kind: "private key" },
  ]);
  assert.equal(JSON.stringify(analysis.secrets).includes("supersecretvalue123"), false);
});

test("flags files with more than 300 lines, but not files at the limit", () => {
  const exactly300 = file("at-limit.ts", Array.from({ length: 300 }, () => "line").join("\n"));
  const over300 = file("too-long.ts", `${Array.from({ length: 301 }, () => "line").join("\n")}\n`);
  const analysis = analyzeFiles("repo", [exactly300, over300]);

  assert.equal(analysis.oversizedFiles.length, 1);
  assert.deepEqual(analysis.oversizedFiles[0], { path: "too-long.ts", lineCount: 301 });
});

test("reports absent README.md, .gitignore, and tests", () => {
  const analysis = analyzeFiles("repo", [file("src/index.ts", "export {};\n")]);

  assert.deepEqual(analysis.checks, { readme: false, gitignore: false, tests: false });
});

test("recognizes root repository files and test files", () => {
  const analysis = analyzeFiles("repo", [
    file("README.md", "# Project\n"),
    file(".gitignore", "dist\n"),
    file("src/analyzer.test.ts", "test();\n"),
  ]);

  assert.deepEqual(analysis.checks, { readme: true, gitignore: true, tests: true });
});

test("calculates Health Score using secret, oversized-file, and missing-check deductions", () => {
  const withAllChecks = [
    file("README.md", "# Project\n"),
    file(".gitignore", "dist\n"),
    file("tests/example.test.ts", "test();\n"),
    file("src/config.ts", 'const apiKey = "supersecretvalue123";\n'),
    file("src/large.ts", Array.from({ length: 301 }, () => "line").join("\n")),
  ];
  const analysis = analyzeFiles("repo", withAllChecks);

  assert.equal(analysis.healthScore, 75);
  assert.equal(analyzeFiles("repo", [file("src/index.ts", "export {};\n")]).healthScore, 70);
});

test("caps deductions and keeps Health Score between zero and one hundred", () => {
  const files = [
    file("README.md", "# Project\n"),
    file(".gitignore", "dist\n"),
    file("tests/example.test.ts", "test();\n"),
    ...Array.from({ length: 8 }, (_, index) =>
      file(`src/secret-${index}.ts`, `const apiKey = "credentialvalue${index}long";\n`)),
    ...Array.from({ length: 5 }, (_, index) =>
      file(`src/large-${index}.ts`, Array.from({ length: 301 }, () => "line").join("\n"))),
  ];

  assert.equal(analyzeFiles("repo", files).healthScore, 20);
  assert.ok(analyzeFiles("repo", files).healthScore >= 0);
  assert.ok(analyzeFiles("repo", files).healthScore <= 100);
});
