#!/usr/bin/env node

import { promises as fs } from 'fs';
import { join } from 'path';
import { SchemaParser } from './schemaParser.js';
import { BlockGenerator } from './blockGenerator.js';
import { GeneratorOptions, OpenAPISchema, GeneratedBlock } from './types.js';


class FlowGenerator {
  private schemaParser!: SchemaParser;
  private blockGenerator: BlockGenerator;

  constructor() {
    this.blockGenerator = new BlockGenerator();
  }

  /**
   * Generate flow blocks from OpenAPI schema
   */
  async generate(options: GeneratorOptions): Promise<GeneratedBlock[]> {
    console.log('🚀 Starting flow block generation...');

    // Load schema
    const schema = await this.loadSchema(options);
    this.schemaParser = new SchemaParser(schema);

    // Extract operations
    console.log('📋 Extracting operations from schema...');
    const configs = this.schemaParser.extractOperations(
      options.resourceFilter,
      options.methodFilter
    );

    console.log(`✅ Found ${configs.length} operations to generate`);

    // Generate blocks
    console.log('🔨 Generating blocks...');
    const blocks: GeneratedBlock[] = [];
    const blockNames = new Set<string>();
    
    for (const config of configs) {
      try {
        const block = this.blockGenerator.generateBlock(config);
        
        // Handle duplicate names using path-based differentiation
        let finalBlockName = block.name;
        let counter = 1;
        while (blockNames.has(finalBlockName)) {
          // Try to create a more descriptive name based on path differences
          const pathSuffix = this.generatePathSuffix(config, counter);
          finalBlockName = pathSuffix ? `${block.name}${pathSuffix}` : `${block.name}_${counter}`;
          counter++;
        }
        
        if (finalBlockName !== block.name) {
          // Update the block with the unique name
          block.name = finalBlockName;
          block.fileName = `${finalBlockName}.ts`;
          block.content = block.content.replace(
            `export const ${block.name.replace(/_\d+$/, '')}: AppBlock`, 
            `export const ${finalBlockName}: AppBlock`
          );
        }
        
        blockNames.add(finalBlockName);
        blocks.push(block);
        console.log(`  ✓ Generated ${finalBlockName} (${block.httpMethod} ${block.path})`);
      } catch (error) {
        console.warn(`  ⚠️  Failed to generate block for ${config.method} ${config.path}:`, error);
      }
    }

    // Write blocks to files
    console.log('💾 Writing blocks to files...');
    await this.writeBlocks(blocks, options.outputDir);

    // Update block registry
    console.log('📝 Updating block registry...');
    await this.updateBlockRegistry(blocks, options.outputDir);

    console.log(`🎉 Successfully generated ${blocks.length} blocks!`);
    return blocks;
  }

  /**
   * Load OpenAPI schema from URL or file
   */
  private async loadSchema(options: GeneratorOptions): Promise<OpenAPISchema> {
    console.log('📥 Loading OpenAPI schema...');

    if (options.schemaUrl) {
      console.log(`  Fetching from: ${options.schemaUrl}`);
      const response = await fetch(options.schemaUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch schema: ${response.status} ${response.statusText}`);
      }
      return await response.json();
    } else if (options.schemaFile) {
      console.log(`  Reading from file: ${options.schemaFile}`);
      const content = await fs.readFile(options.schemaFile, 'utf-8');
      return JSON.parse(content);
    } else {
      throw new Error('Either schemaUrl or schemaFile must be provided');
    }
  }

  /**
   * Write generated blocks to files
   */
  private async writeBlocks(blocks: GeneratedBlock[], outputDir: string): Promise<void> {
    // Ensure output directory exists
    await fs.mkdir(outputDir, { recursive: true });

    // Write each block file
    for (const block of blocks) {
      const filePath = join(outputDir, block.fileName);
      await fs.writeFile(filePath, block.content, 'utf-8');
      console.log(`  ✓ Wrote ${block.fileName}`);
    }
  }

  /**
   * Generate a path-based suffix to differentiate duplicate block names
   */
  private generatePathSuffix(config: any, counter: number): string | null {
    // For first collision attempt, try to find a meaningful differentiator from the path
    if (counter === 1) {
      // Handle proxy with additional path parameter
      if (config.path.includes('/proxy/{path}')) {
        return 'WithPath';
      }
      
      // Look for unique path segments that could differentiate
      const pathSegments = config.path.split('/').filter((s: string) => s && !s.startsWith('{'));
      const meaningfulSegments = pathSegments.filter((s: string) => 
        !['api', 'v1', 'namespaces'].includes(s) && s.length > 2
      );
      
      if (meaningfulSegments.length > 1) {
        const lastMeaningfulSegment = meaningfulSegments[meaningfulSegments.length - 1];
        // If this segment isn't already captured in subresource handling
        if (!['status', 'scale', 'proxy', 'attach', 'exec', 'log', 'portforward', 'binding', 'eviction', 'token', 'finalize', 'ephemeralcontainers', 'resize'].includes(lastMeaningfulSegment)) {
          return this.capitalize(lastMeaningfulSegment);
        }
      }
    }
    
    // Fallback to numeric suffix for subsequent collisions
    return null;
  }

  /**
   * Capitalize first letter of a string
   */
  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Update block registry index file
   */
  private async updateBlockRegistry(blocks: GeneratedBlock[], outputDir: string): Promise<void> {
    const indexPath = join(outputDir, 'index.ts');
    
    // Generate imports
    const imports = blocks
      .map(block => `import { ${block.name} } from './${block.fileName.replace('.ts', '')}.js';`)
      .join('\n');

    // Generate block dictionary
    const blockEntries = blocks
      .map(block => `  ${block.name}: ${block.name},`)
      .join('\n');

    // Generate exports
    const exports = blocks
      .map(block => block.name)
      .join(', ');

    const indexContent = `/**
 * Generated Block Registry for Kubernetes API
 * 
 * This file is auto-generated. Do not edit manually.
 * Generated on: ${new Date().toISOString()}
 */

${imports}

/**
 * Dictionary of all available blocks
 */
export const blocks = {
${blockEntries}
} as const;

// Named exports for individual blocks
export { ${exports} };
`;

    await fs.writeFile(indexPath, indexContent, 'utf-8');
    console.log('  ✓ Updated index.ts');
  }
}

/**
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  
  // Parse command line arguments
  const options: GeneratorOptions = {
    outputDir: './blocks',
    schemaUrl: 'https://raw.githubusercontent.com/kubernetes/kubernetes/release-1.33/api/openapi-spec/v3/api__v1_openapi.json',
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--output':
      case '-o':
        options.outputDir = args[++i];
        break;
      case '--schema-url':
        options.schemaUrl = args[++i];
        options.schemaFile = undefined;
        break;
      case '--schema-file':
        options.schemaFile = args[++i];
        options.schemaUrl = undefined;
        break;
      case '--resources':
      case '-r':
        options.resourceFilter = args[++i].split(',');
        break;
      case '--methods':
      case '-m':
        options.methodFilter = args[++i].split(',').map(m => m.toUpperCase());
        break;
      case '--help':
      case '-h':
        console.log(`
Usage: node generator.js [options]

Options:
  -o, --output <dir>           Output directory (default: ./blocks/generated)
  --schema-url <url>           OpenAPI schema URL
  --schema-file <file>         OpenAPI schema file path
  -r, --resources <list>       Comma-separated resource filter (e.g., configmaps,pods)
  -m, --methods <list>         Comma-separated HTTP methods (e.g., GET,POST,PUT)
  -h, --help                   Show this help

Examples:
  node generator.js --resources configmaps --methods GET,PUT
  node generator.js --schema-file ./schema.json --output ./blocks
`);
        process.exit(0);
      default:
        console.warn(`Unknown argument: ${arg}`);
    }
  }

  try {
    const generator = new FlowGenerator();
    await generator.generate(options);
  } catch (error) {
    console.error('❌ Generation failed:', error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { FlowGenerator };