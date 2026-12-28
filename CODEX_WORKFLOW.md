# Codex CLI workflow

This document records the Codex CLI assisted workflow used to scaffold and verify RepoPilot.

## Scaffold

Codex inspected the empty project directory and created a Node.js package using TypeScript and Commander.js. The scaffold added `package.json`, `tsconfig.json`, and the `src/` modules for CLI commands, recursive file scanning, repository analysis, and text and HTML reporting. The CLI exposes `scan <path>` and `report <path>`.

## Build

Dependencies were installed with:

```sh
npm install
```

The TypeScript project was compiled with:

```sh
npm run build
```

The build completed without TypeScript errors. Generated files are written to `dist/`, which is excluded by `.gitignore`.

## Tests

Analyzer tests use Node's built-in `node:test` runner. They cover secret-pattern detection, the 300-line threshold, repository presence checks, and Health Score deductions and caps. The test command builds TypeScript and runs the compiled tests:

```sh
npm test
```

Tests create their input file records in memory and do not access external services or repository contents.
