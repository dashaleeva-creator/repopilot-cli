# RepoPilot Codex Evidence Pack

This document records the software lifecycle work completed on RepoPilot with OpenAI Codex CLI. The implementation used GPT-6-Luna low for fast scaffolding and boilerplate, followed by targeted verification prompts for edge-case debugging and follow-up changes.

## 1. Understand

Codex inspected the repository before editing. The project directory was empty, so there were no existing commands, architecture rules, tests, or conventions to preserve. The requested outcome was a Node.js and TypeScript CLI named `repopilot`, using Commander.js and exposing `scan <path>` and `report <path>`.

## 2. Plan

The work was divided into a small CLI layer and reusable modules:

- `src/cli.ts` parses commands and delegates work.
- `src/scanner.ts` enumerates files beneath a requested root.
- `src/analyzer.ts` calculates inventory, repository checks, findings, and Health Score.
- `src/reporter.ts` formats terminal, Markdown, and HTML output.

The plan included NodeNext TypeScript settings, npm scripts, tests using Node's built-in runner, documentation, and CI.

## 3. Scaffold

Codex created `package.json`, `tsconfig.json`, and the initial `src/` module structure. Commander.js was selected for command parsing, with `tsx` for development and `tsc` for compilation. Dependencies were installed using:

```sh
npm install
```

## 4. Implement

The CLI gained `scan <path>` and `report <path>`. Scanning and analysis were extended to identify likely hardcoded credentials, flag files over 300 lines, check for root `README.md`, root `.gitignore`, and tests, and calculate a 0–100 Health Score. Both commands support `--html`, which writes `repopilot-report.html` in the current working directory.

The scanner skips `.git`, `node_modules`, `tests`, and `dist`. It also skips the root-relative `src/analyzer.ts`, whose detector expressions could match the scanner's own rules. Findings retain file, line, and kind without the suspected secret value.

## 5. Debug

Targeted verification prompts were used for edge cases and follow-up behavior, including exact 300-line boundaries, score deductions and caps, scanner self-matches, and generated build output. A first score-cap test exposed a fixture that used a bare `token` name not covered by the configured credential-assignment patterns; the fixture was changed to use the supported `apiKey` pattern. The scanner exclusions were then expanded to avoid self-matching fixtures and scanning compiled `dist` output.

## 6. Test

Analyzer unit tests were added in `tests/analyzer.test.ts` with Node's built-in `node:test` and strict assertions. They cover secret detection without value exposure, the oversized-file threshold, missing and present repository checks, Health Score math, and deduction caps.

The test script builds the TypeScript project and runs the compiled tests:

```sh
npm test
```

The recorded run completed with 6 tests passing and 0 failures. TypeScript compilation was also run with:

```sh
npm run build
```

The recorded build completed without TypeScript errors.

## 7. Document

`README.md` documents requirements, setup, development commands, CLI usage, sample output, the Health Score deductions, and the heuristic limits of regex-based secret detection. `.gitignore` excludes `node_modules/`, `dist/`, and `repopilot-report.html`. `AGENTS.md` defines repository conventions, module boundaries, verification expectations, and safety constraints for future work.

## 8. Automate

GitHub Actions runs on every push. The workflow installs the locked dependencies with `npm ci`, then runs both the production build and test command:

```sh
npm run build
npm test
```

The workflow is defined in `.github/workflows/ci.yml` and uses the repository's Node.js 20 minimum.
