import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { correlate } from './src/index.js';
import { config } from './src/config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  // Get file path from command line
  const filePath = process.argv[2];

  if (!filePath) {
    console.error('Usage: node test.js <path-to-dynatrace-payload.json>');
    process.exit(1);
  }

  // Resolve the file path
  const fullPath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);

  // Read the file
  let payload;
  try {
    const content = fs.readFileSync(fullPath, 'utf-8');
    payload = JSON.parse(content);
    console.log(`✓ Loaded payload from: ${fullPath}\n`);
  } catch (error) {
    console.error(`✗ Failed to load file: ${error.message}`);
    process.exit(1);
  }

  // Run correlation
  try {
    console.log('Running correlation pipeline...\n');
    const result = await correlate(payload, config.elasticsearch);

    // Output result
    console.log(JSON.stringify(result, null, 2));
    
    // Summary
    console.log(`\n--- Summary ---`);
    console.log(`Success: ${result.success}`);
    console.log(`Selected Layer: ${result.selectedLayer || 'NONE'}`);
    console.log(`Logs Found: ${result.logsCount}`);
  } catch (error) {
    console.error('✗ Correlation failed:', error.message);
    process.exit(1);
  }
}

main();
