#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import CorrelationEngine from '../core/correlation-engine.js';
import config from '../config/env.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = {
    file: null,
    pretty: false,
    verbose: false,
    saveOutput: null,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file' && i + 1 < args.length) {
      parsed.file = args[i + 1];
      i++;
    } else if (args[i] === '--pretty') {
      parsed.pretty = true;
    } else if (args[i] === '--verbose') {
      parsed.verbose = true;
    } else if (args[i] === '--save-output' && i + 1 < args.length) {
      parsed.saveOutput = args[i + 1];
      i++;
    }
  }

  return parsed;
}

/**
 * Load Dynatrace payload from file
 */
function loadPayload(filePath) {
  try {
    const absolutePath = path.isAbsolute(filePath) 
      ? filePath 
      : path.resolve(process.cwd(), filePath);

    logger.info(`Loading Dynatrace payload from: ${absolutePath}`);

    if (!fs.existsSync(absolutePath)) {
      logger.error(`File not found: ${absolutePath}`);
      process.exit(1);
    }

    const content = fs.readFileSync(absolutePath, 'utf-8');
    const payload = JSON.parse(content);

    logger.info('Payload loaded successfully');
    return payload;
  } catch (error) {
    logger.error(`Failed to load payload: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Format and print result
 */
function printResult(result, pretty = false) {
  const output = pretty 
    ? JSON.stringify(result, null, 2) 
    : JSON.stringify(result);

  console.log(output);
}

/**
 * Save result to file
 */
function saveResult(result, filePath) {
  try {
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);

    // Create directory if it doesn't exist
    const dir = path.dirname(absolutePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(absolutePath, JSON.stringify(result, null, 2), 'utf-8');
    logger.info(`Result saved to: ${absolutePath}`);
  } catch (error) {
    logger.error(`Failed to save result: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Print usage information
 */
function printUsage() {
  console.log(`
Usage: node src/cli/run.js [options]

Options:
  --file <path>              Path to Dynatrace problem payload JSON file
  --pretty                   Pretty-print JSON output
  --verbose                  Enable verbose logging
  --save-output <path>       Save output to file
  --help                     Show this help message

Examples:
  node src/cli/run.js --file ./examples/dynatrace-problem-1.json --pretty
  node src/cli/run.js --file ./examples/dynatrace-problem-1.json --pretty --save-output ./output/result.json
  `);
}

/**
 * Main CLI entry point
 */
async function main() {
  const args = parseArgs();

  if (args.help || args.file === null) {
    printUsage();
    process.exit(args.file === null ? 1 : 0);
  }

  try {
    // Load payload
    const payload = loadPayload(args.file);

    // Initialize correlation engine
    const engine = new CorrelationEngine({
      elasticsearch: config.elasticsearch,
      queryBuilder: {
        maxLogsPerLayer: config.service.maxLogsPerLayer,
        timeWindowExtensionFactor: config.service.timeWindowExtensionFactor,
      },
      fallback: {
        enabled: config.fallback.enabled,
        maxLayers: config.fallback.maxLayers,
      },
    });

    // Run correlation
    const result = await engine.correlate(payload);

    // Print result
    printResult(result, args.pretty);

    // Save result if requested
    if (args.saveOutput) {
      saveResult(result, args.saveOutput);
    }

    // Exit with appropriate code
    process.exit(result.success ? 0 : 1);
  } catch (error) {
    logger.error(`CLI error: ${error.message}`);
    process.exit(1);
  }
}

main();
