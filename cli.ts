#!/usr/bin/env node
import { Command } from "commander";
import { analyzeFiles } from "./analyzer.js";
import { formatReport, formatSummary, saveHtmlReport } from "./reporter.js";
import { scanPath } from "./scanner.js";

const program = new Command();

program
  .name("repopilot")
  .description("Scan a repository and generate a file inventory report.")
  .version("0.1.0");

async function analyzePath(inputPath: string) {
  const files = await scanPath(inputPath);
  return analyzeFiles(inputPath, files);
}

program
  .command("scan <path>")
  .description("Scan a directory and print a concise inventory summary.")
  .option("--html", "save an HTML health dashboard")
  .action(async (inputPath: string, options: { html?: boolean }) => {
    try {
      const analysis = await analyzePath(inputPath);
      console.log(formatSummary(analysis));
      if (options.html) console.log(`HTML report saved to ${await saveHtmlReport(analysis)}`);
    } catch (error) {
      console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  });

program
  .command("report <path>")
  .description("Scan a directory and print a Markdown report.")
  .option("--html", "save an HTML health dashboard")
  .action(async (inputPath: string, options: { html?: boolean }) => {
    try {
      const analysis = await analyzePath(inputPath);
      if (options.html) console.log(`HTML report saved to ${await saveHtmlReport(analysis)}`);
      else console.log(formatReport(analysis));
    } catch (error) {
      console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  });

await program.parseAsync(process.argv);
