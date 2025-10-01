#!/usr/bin/env node

import { Command } from 'commander';
import { readFile } from 'fs/promises';
import { LEIResolver } from './resolver.js';
import { OutputWriter } from './output-writer.js';
import type { InputEntity } from './types.js';

const program = new Command();

program
  .name('gleif-poc')
  .description('GLEIF LEI API proof of concept for entity resolution')
  .version('1.0.0');

program
  .command('resolve')
  .description('Resolve entity to LEI record(s)')
  .option('--taxId <id>', 'Tax ID or local registry ID')
  .option('--name <name>', 'Legal entity name')
  .option('--country <code>', 'ISO-2 country code')
  .option('--input <file>', 'JSON file with entity/entities to resolve')
  .option('--related', 'Include related LEIs (parents/children)')
  .option('--outDir <dir>', 'Output directory for results', './out')
  .action(async (options) => {
    try {
      const resolver = new LEIResolver();
      const writer = new OutputWriter(options.outDir);
      
      let inputs: InputEntity[] = [];

      // Build input from CLI flags or file
      if (options.input) {
        console.log(`Reading input from: ${options.input}`);
        const fileContent = await readFile(options.input, 'utf-8');
        const parsed = JSON.parse(fileContent);
        
        // Handle both single object and array
        inputs = Array.isArray(parsed) ? parsed : [parsed];
        console.log(`Loaded ${inputs.length} entity/entities from file`);
      } else {
        // Build from CLI flags
        const entity: InputEntity = {};
        
        if (options.taxId) entity.taxId = options.taxId;
        if (options.name) entity.name = options.name;
        if (options.country) entity.country = options.country;
        
        if (Object.keys(entity).length === 0) {
          console.error('Error: Must provide either --input file or at least one of --taxId, --name, --country');
          process.exit(1);
        }
        
        inputs = [entity];
      }

      // Validate inputs
      for (const input of inputs) {
        if (!input.taxId && !input.name) {
          console.error('Error: Each entity must have at least taxId or name');
          process.exit(1);
        }
      }

      // Resolve entities
      console.log(`\n${'='.repeat(60)}`);
      console.log('Starting LEI resolution...');
      console.log(`${'='.repeat(60)}`);
      
      const results = await resolver.resolveMany(inputs, options.related);

      // Write results
      console.log(`\n${'='.repeat(60)}`);
      console.log('Writing results...');
      console.log(`${'='.repeat(60)}`);
      
      const filepaths = await writer.writeResults(results);

      // Summary
      console.log(`\n${'='.repeat(60)}`);
      console.log('Summary');
      console.log(`${'='.repeat(60)}`);
      console.log(`Total inputs: ${inputs.length}`);
      console.log(`Total results: ${results.length}`);
      console.log(`Matches found: ${results.filter(r => r.matches.length > 0).length}`);
      console.log(`No matches: ${results.filter(r => r.matches.length === 0).length}`);
      console.log(`\nOutput files:`);
      filepaths.forEach((fp, i) => console.log(`  ${i + 1}. ${fp}`));
      console.log(`\n✓ Done!`);
      
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();

