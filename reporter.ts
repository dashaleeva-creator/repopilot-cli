import { writeFile } from "node:fs/promises";
import type { RepositoryAnalysis } from "./analyzer.js";
import path from "node:path";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatSummary(analysis: RepositoryAnalysis): string {
  const missing = Object.entries(analysis.checks)
    .filter(([, present]) => !present)
    .map(([check]) => check === "gitignore" ? ".gitignore" : check === "readme" ? "README.md" : "tests");
  return [
    `Scanned ${analysis.rootPath}`,
    `Files: ${analysis.fileCount}`,
    `Total size: ${formatBytes(analysis.totalBytes)}`,
    `Health score: ${analysis.healthScore}/100`,
    `Secrets detected: ${analysis.secrets.length}`,
    `Oversized files (>300 lines): ${analysis.oversizedFiles.length}`,
    `Missing: ${missing.length ? missing.join(", ") : "none"}`,
  ].join("\n");
}

export function formatReport(analysis: RepositoryAnalysis): string {
  const extensions = Object.entries(analysis.filesByExtension)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([extension, count]) => `| ${extension} | ${count} |`);
  const largestFiles = analysis.largestFiles.map(
    (file) => `| ${file.path} | ${formatBytes(file.size)} |`,
  );

  return [
    `# Repository report: ${analysis.rootPath}`,
    "",
    `- Files: ${analysis.fileCount}`,
    `- Total size: ${formatBytes(analysis.totalBytes)}`,
    `- **Health score: ${analysis.healthScore}/100**`,
    "",
    "## Files by extension",
    "",
    "| Extension | Files |",
    "| --- | ---: |",
    ...(extensions.length ? extensions : ["| _(none)_ | 0 |"]),
    "",
    "## Largest files",
    "",
    "| File | Size |",
    "| --- | ---: |",
    ...(largestFiles.length ? largestFiles : ["| _(none)_ | 0 B |"]),
    "",
    "## Health checks",
    "",
    ...Object.entries(analysis.checks).map(([name, present]) => `- ${present ? "✅" : "❌"} ${name === "readme" ? "README.md" : name === "gitignore" ? ".gitignore" : "Tests"}`),
    "",
    "## Oversized files (over 300 lines)",
    "",
    ...(analysis.oversizedFiles.length
      ? analysis.oversizedFiles.map((file) => `- ${file.path}: ${file.lineCount} lines`)
      : ["None"]),
    "",
    "## Potential hardcoded secrets",
    "",
    ...(analysis.secrets.length
      ? analysis.secrets.map((finding) => `- ${finding.path}:${finding.line} — ${finding.kind}`)
      : ["None detected"]),
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

export function formatHtmlReport(analysis: RepositoryAnalysis): string {
  const checkCards = Object.entries(analysis.checks)
    .map(([name, present]) => `<div class="check ${present ? "ok" : "missing"}"><span>${present ? "✓" : "!"}</span><div><strong>${escapeHtml(name === "readme" ? "README.md" : name === "gitignore" ? ".gitignore" : "Tests")}</strong><small>${present ? "Found" : "Missing"}</small></div></div>`)
    .join("");
  const secretRows = analysis.secrets.map((finding) => `<tr><td>${escapeHtml(finding.path)}</td><td>${finding.line}</td><td>${escapeHtml(finding.kind)}</td></tr>`).join("");
  const oversizedRows = analysis.oversizedFiles.map((file) => `<tr><td>${escapeHtml(file.path)}</td><td>${file.lineCount}</td></tr>`).join("");
  const extensionRows = Object.entries(analysis.filesByExtension).sort(([a], [b]) => a.localeCompare(b))
    .map(([extension, count]) => `<tr><td>${escapeHtml(extension)}</td><td>${count}</td></tr>`).join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RepoPilot Health Report</title><style>
:root{color-scheme:light;--ink:#172033;--muted:#67738a;--line:#e3e8f0;--blue:#4f6df5;--bg:#f4f7fb}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}.wrap{max-width:1040px;margin:40px auto;padding:0 22px}.hero{background:linear-gradient(120deg,#17284c,#405edb);color:white;border-radius:18px;padding:30px 34px;box-shadow:0 14px 35px #253c7025}.eyebrow{font-size:12px;text-transform:uppercase;letter-spacing:.13em;opacity:.75}.hero h1{margin:8px 0;font-size:28px}.hero p{margin:0;color:#dce4ff;overflow-wrap:anywhere}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:18px 0}.card,section{background:white;border:1px solid var(--line);border-radius:14px;padding:20px;box-shadow:0 4px 14px #26375408}.metric small,.check small{display:block;color:var(--muted)}.metric strong{display:block;font-size:28px;margin-top:4px}.score{color:var(--blue)}.checks{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.check{display:flex;gap:12px;align-items:center;padding:12px;background:#f7f9fc;border-radius:10px}.check span{display:grid;place-items:center;border-radius:50%;width:30px;height:30px;background:#dcf6e8;color:#16784a;font-weight:700}.check.missing span{background:#fff0df;color:#a75a08}section{margin-top:16px}h2{font-size:17px;margin:0 0 14px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}th{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.06em}tr:last-child td{border:0}.empty{color:var(--muted)}footer{text-align:center;color:var(--muted);font-size:12px;padding:24px}@media(max-width:700px){.grid,.checks{grid-template-columns:1fr}.wrap{margin:18px auto}.hero{padding:24px}}
</style></head><body><main class="wrap"><header class="hero"><div class="eyebrow">RepoPilot · Repository health</div><h1>Repository dashboard</h1><p>${escapeHtml(path.resolve(analysis.rootPath))}</p></header>
<div class="grid"><div class="card metric"><small>Health score</small><strong class="score">${analysis.healthScore}<span style="font-size:15px;color:#67738a"> / 100</span></strong></div><div class="card metric"><small>Files scanned</small><strong>${analysis.fileCount}</strong></div><div class="card metric"><small>Total size</small><strong>${formatBytes(analysis.totalBytes)}</strong></div></div>
<section><h2>Repository checks</h2><div class="checks">${checkCards}</div></section>
<section><h2>Potential hardcoded secrets <span style="color:#67738a">(${analysis.secrets.length})</span></h2>${secretRows ? `<table><thead><tr><th>File</th><th>Line</th><th>Finding</th></tr></thead><tbody>${secretRows}</tbody></table>` : '<p class="empty">No potential secrets detected.</p>'}</section>
<section><h2>Oversized files <span style="color:#67738a">(over 300 lines)</span></h2>${oversizedRows ? `<table><thead><tr><th>File</th><th>Lines</th></tr></thead><tbody>${oversizedRows}</tbody></table>` : '<p class="empty">No oversized files found.</p>'}</section>
<section><h2>Files by extension</h2>${extensionRows ? `<table><thead><tr><th>Extension</th><th>Files</th></tr></thead><tbody>${extensionRows}</tbody></table>` : '<p class="empty">No files found.</p>'}</section>
<footer>Generated by RepoPilot</footer></main></body></html>`;
}

export async function saveHtmlReport(analysis: RepositoryAnalysis, outputPath = "repopilot-report.html"): Promise<string> {
  const resolvedPath = path.resolve(outputPath);
  await writeFile(resolvedPath, formatHtmlReport(analysis), "utf8");
  return resolvedPath;
}
