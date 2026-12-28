import path from "node:path";
import type { ScannedFile } from "./scanner.js";

export interface RepositoryAnalysis {
  rootPath: string;
  fileCount: number;
  totalBytes: number;
  filesByExtension: Record<string, number>;
  largestFiles: ScannedFile[];
  oversizedFiles: Array<Pick<ScannedFile, "path" | "lineCount">>;
  secrets: SecretFinding[];
  checks: RepositoryChecks;
  healthScore: number;
}

export interface SecretFinding {
  path: string;
  line: number;
  kind: string;
}

export interface RepositoryChecks {
  readme: boolean;
  gitignore: boolean;
  tests: boolean;
}

const secretPatterns: Array<{ kind: string; pattern: RegExp }> = [
  { kind: "AWS access key", pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { kind: "GitHub token", pattern: /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g },
  { kind: "private key", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { kind: "credential assignment", pattern: /\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password|secret)\b\s*[:=]\s*["']?([A-Za-z0-9_./+=-]{12,})/gi },
];

export function analyzeFiles(rootPath: string, files: ScannedFile[]): RepositoryAnalysis {
  const filesByExtension: Record<string, number> = {};
  const secrets: SecretFinding[] = [];

  for (const file of files) {
    const extension = path.extname(file.path).toLowerCase() || "[no extension]";
    filesByExtension[extension] = (filesByExtension[extension] ?? 0) + 1;
    const lines = file.content.split(/\r\n|\r|\n/);
    lines.forEach((line, index) => {
      for (const rule of secretPatterns) {
        rule.pattern.lastIndex = 0;
        if (rule.pattern.test(line)) secrets.push({ path: file.path, line: index + 1, kind: rule.kind });
      }
    });
  }

  const paths = files.map((file) => file.path.replaceAll("\\", "/").toLowerCase());
  const checks: RepositoryChecks = {
    readme: paths.some((filePath) => filePath === "readme.md"),
    gitignore: paths.some((filePath) => filePath === ".gitignore"),
    tests: paths.some((filePath) => /(^|\/)(tests?|__tests__)(\/|$)/.test(filePath)) ||
      paths.some((filePath) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(filePath)),
  };
  const oversizedFiles = files
    .filter((file) => file.lineCount > 300)
    .map(({ path: filePath, lineCount }) => ({ path: filePath, lineCount }));
  const missingCheckCount = Object.values(checks).filter((present) => !present).length;
  const healthScore = Math.max(0, Math.min(100,
    100 - Math.min(secrets.length * 20, 60) - Math.min(oversizedFiles.length * 5, 20) - missingCheckCount * 10,
  ));

  return {
    rootPath,
    fileCount: files.length,
    totalBytes: files.reduce((total, file) => total + file.size, 0),
    filesByExtension,
    largestFiles: [...files].sort((a, b) => b.size - a.size).slice(0, 5),
    oversizedFiles,
    secrets,
    checks,
    healthScore,
  };
}
