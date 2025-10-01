import { writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import type { OutputResult, InputEntity } from './types.js';

export class OutputWriter {
  private outDir: string;

  constructor(outDir: string = './out') {
    this.outDir = outDir;
  }

  /**
   * Write a single result to a JSON file
   */
  async writeResult(result: OutputResult): Promise<string> {
    await this.ensureOutDir();

    const filename = this.generateFilename(result.input);
    const filepath = join(this.outDir, filename);

    await writeFile(filepath, JSON.stringify(result, null, 2), 'utf-8');
    
    return filepath;
  }

  /**
   * Write multiple results to separate JSON files
   */
  async writeResults(results: OutputResult[]): Promise<string[]> {
    await this.ensureOutDir();

    const filepaths: string[] = [];

    for (const result of results) {
      const filepath = await this.writeResult(result);
      filepaths.push(filepath);
    }

    return filepaths;
  }

  /**
   * Ensure output directory exists
   */
  private async ensureOutDir(): Promise<void> {
    try {
      await mkdir(this.outDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, that's ok
    }
  }

  /**
   * Generate a unique filename based on the input
   */
  private generateFilename(input: InputEntity): string {
    const timestamp = Date.now();
    
    if (input.taxId) {
      const safeTaxId = input.taxId.replace(/[^a-zA-Z0-9]/g, '_');
      return `${safeTaxId}_${timestamp}.json`;
    }
    
    if (input.name) {
      const safeName = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .substring(0, 50);
      return `${safeName}_${timestamp}.json`;
    }

    return `result_${timestamp}.json`;
  }
}

