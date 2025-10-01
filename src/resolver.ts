import { GleifClient } from './gleif-client.js';
import type { InputEntity, OutputResult, LEIMatch, SearchStrategy } from './types.js';

export class LEIResolver {
  private client: GleifClient;

  constructor() {
    this.client = new GleifClient();
  }

  /**
   * Resolve a single entity to LEI record(s)
   */
  async resolve(input: InputEntity, includeRelated: boolean = false): Promise<OutputResult> {
    let matches: LEIMatch[] = [];
    let strategy: SearchStrategy | 'none' = 'none';

    // Strategy 1: Try by taxId first
    if (input.taxId) {
      console.log(`Searching by taxId: ${input.taxId}${input.country ? ` (${input.country})` : ''}`);
      matches = await this.client.searchByTaxId(input.taxId, input.country);
      
      if (matches.length > 0) {
        strategy = 'taxId';
        console.log(`✓ Found ${matches.length} match(es) by taxId`);
      }
    }

    // Strategy 2: Fallback to name + country
    if (matches.length === 0 && input.name) {
      console.log(`Searching by name: ${input.name}${input.country ? ` (${input.country})` : ''}`);
      matches = await this.client.searchByName(input.name, input.country);
      
      if (matches.length > 0) {
        strategy = 'name';
        console.log(`✓ Found ${matches.length} match(es) by name`);
      }
    }

    // Strategy 3: Fuzzy search as last resort
    if (matches.length === 0 && input.name) {
      console.log(`Trying fuzzy search: ${input.name}${input.country ? ` (${input.country})` : ''}`);
      matches = await this.client.searchFuzzy(input.name, input.country);
      
      if (matches.length > 0) {
        strategy = 'fuzzy';
        console.log(`✓ Found ${matches.length} match(es) via fuzzy search`);
      }
    }

    if (matches.length === 0) {
      console.log('✗ No matches found');
    }

    // Build result
    const result: OutputResult = {
      input,
      strategy,
      matches,
    };

    // Fetch relationships if requested and we have matches
    if (includeRelated && matches.length > 0) {
      console.log('Fetching relationship data...');
      // For simplicity, just get relationships for the first match
      const primaryLei = matches[0].id;
      result.related = await this.client.getRelationships(primaryLei);
      
      if (result.related) {
        const relCount = [
          result.related.directParent,
          result.related.ultimateParent,
          ...result.related.directChildren,
          ...result.related.ultimateChildren,
        ].filter(Boolean).length;
        console.log(`✓ Found ${relCount} related entities`);
      }
    }

    return result;
  }

  /**
   * Resolve multiple entities
   */
  async resolveMany(inputs: InputEntity[], includeRelated: boolean = false): Promise<OutputResult[]> {
    const results: OutputResult[] = [];

    for (let i = 0; i < inputs.length; i++) {
      console.log(`\n[${i + 1}/${inputs.length}] Processing entity...`);
      const result = await this.resolve(inputs[i], includeRelated);
      results.push(result);
    }

    return results;
  }
}

