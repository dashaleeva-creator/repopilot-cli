# RepoPilot repository guidance

## Project conventions

- Keep the CLI focused on repository inventory and health reporting.
- Use clear names and small, single-purpose modules. Keep generated output in `dist/`; do not commit build artifacts, dependency folders, or generated HTML reports.
- Preserve the existing npm scripts and update documentation when command behavior or setup changes.
- Use Node.js built-ins where they are sufficient. Add a dependency only when it provides a clear benefit to this small CLI.
- Treat filesystem paths as user input. Resolve paths deliberately, produce useful errors, and avoid following or modifying files outside the requested operation.

## TypeScript architecture

- Use strict TypeScript and the existing NodeNext module configuration. Relative TypeScript imports should use the `.js` extension so compiled ESM imports resolve correctly.
- Keep command parsing and process output in `src/cli.ts`.
- Keep recursive file enumeration and scan exclusions in `src/scanner.ts`.
- Keep repository checks, finding types, and Health Score calculations in `src/analyzer.ts`.
- Keep Markdown, console summary, and HTML presentation in `src/reporter.ts`.
- Share typed data through interfaces instead of coupling modules through console output or filesystem side effects.
- Do not expose suspected secret values in findings or generated reports. Escape user-controlled text inserted into HTML.
- Keep exclusions explicit and documented; currently scans omit `.git`, `node_modules`, `tests`, and `dist`, as well as the root-relative `src/analyzer.ts` detector definitions.

## Tests and verification

- Add unit tests under `tests/` using Node's built-in `node:test` and `node:assert/strict` APIs.
- Test analyzer behavior with in-memory `ScannedFile` values where possible. Cover thresholds, missing checks, scoring boundaries, and safe rendering of findings when changing related behavior.
- Run `npm test` before considering a change complete. This script compiles the TypeScript project and runs the compiled test files in `dist/tests/`.
- Run `npm run build` when changing source, TypeScript configuration, or package scripts. CI runs both build and test for every push.
- Do not rely on tests that access network services or scan the developer's machine.

## Safety constraints

- Secret detection is heuristic. Report only location and finding kind; never print or persist the matching credential text.
- Do not execute files found during a scan. Scanning should remain read-only.
- Keep report output at the explicit generated filename `repopilot-report.html`; do not overwrite arbitrary user paths unless an explicit output option is introduced and documented.
- Keep filesystem traversal bounded to the requested root and skip known generated or irrelevant directories. Be careful when adding symlink traversal or content parsing.
- Validate changes to scan exclusions so test fixtures and compiled output do not cause self-matches or duplicate findings.
