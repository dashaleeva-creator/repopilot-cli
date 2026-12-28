import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

export interface ScannedFile {
  path: string;
  size: number;
  lineCount: number;
  content: string;
}

const ignoredDirectories = new Set([".git", "node_modules", "tests", "dist"]);

/** Recursively list regular files beneath a directory. */
export async function scanPath(rootPath: string): Promise<ScannedFile[]> {
  const absoluteRoot = path.resolve(rootPath);
  const rootStat = await stat(absoluteRoot);

  if (!rootStat.isDirectory()) {
    throw new Error(`Path is not a directory: ${absoluteRoot}`);
  }

  const files: ScannedFile[] = [];
  async function visit(directory: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (ignoredDirectories.has(entry.name.toLowerCase())) continue;
        await visit(entryPath);
      } else if (entry.isFile()) {
        const relativePath = path.relative(absoluteRoot, entryPath).replaceAll("\\", "/");
        // The analyzer contains the detector expressions themselves, which can
        // look like credentials to the same rules used against scanned files.
        if (relativePath.toLowerCase() === "src/analyzer.ts") continue;
        const [fileStat, content] = await Promise.all([
          stat(entryPath),
          readFile(entryPath, "utf8"),
        ]);
        const lineCount = content.length === 0
          ? 0
          : content.split(/\r\n|\r|\n/).length - (/(?:\r\n|\r|\n)$/.test(content) ? 1 : 0);
        files.push({ path: relativePath, size: fileStat.size, lineCount, content });
      }
    }
  }

  await visit(absoluteRoot);
  return files;
}
