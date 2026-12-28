# RepoPilot

RepoPilot is a small Node.js and TypeScript command-line tool for reviewing a repository's basic health. It inventories files, looks for likely hardcoded credentials, flags large source files, checks for common project files, and calculates a Health Score from 0 to 100.

## Requirements

- Node.js 20 or newer
- npm

## Setup

```sh
npm install
npm run build
```

Run directly from TypeScript during development:

```sh
npm run dev -- scan .
npm run dev -- report .
```

After building, run the compiled CLI with Node:

```sh
node dist/src/cli.js scan .
node dist/src/cli.js report .
```

## Commands

### Scan a directory

```sh
npm run dev -- scan ./my-project
```

`scan` prints a concise summary. It recursively scans regular files and skips `.git` and `node_modules`. It detects common credential patterns such as AWS access keys, GitHub tokens, private key headers, and credential assignments. Findings show file and line locations without printing the suspected value.

Files over 300 lines are flagged. The repository checks look for a root `README.md`, a root `.gitignore`, and test files or test directories. Health Score starts at 100 and subtracts 20 per detected secret (up to 60), 5 per oversized file (up to 20), and 10 for each missing check.

Example output:

```text
Scanned ./my-project
Files: 18
Total size: 42.6 KB
Health score: 95/100
Secrets detected: 0
Oversized files (>300 lines): 1
Missing: none
```

### Generate a Markdown report

```sh
npm run dev -- report ./my-project
```

### Save an HTML dashboard

Both commands accept `--html`. The dashboard is written to `repopilot-report.html` in the current working directory.

```sh
npm run dev -- scan ./my-project --html
# or
npm run dev -- report ./my-project --html
```

## Development scripts

```sh
npm run dev -- scan .  # run from TypeScript
npm run build          # compile src and tests to dist/
npm test               # build and run the Node.js test suite
```

## Scope

Secret detection uses regular expressions and can produce false positives or miss credentials that do not match its patterns. Treat findings as review prompts; this lightweight scanner does not validate credentials or replace a dedicated secret scanning tool.
