# Kubernetes Flow Block Generator

This generator automatically creates flow blocks from Kubernetes OpenAPI schemas. It parses the OpenAPI v3 specification and generates TypeScript flow blocks for each API operation.

## Features

- ✅ **Automatic Block Generation**: Creates flow blocks from OpenAPI schema
- ✅ **Multiple HTTP Methods**: Supports GET, POST, PUT, DELETE, PATCH operations
- ✅ **Resource Filtering**: Generate blocks for specific resources (e.g., ConfigMaps, Pods)
- ✅ **Method Filtering**: Generate blocks for specific HTTP methods
- ✅ **Type-Safe**: Generates proper TypeScript types from OpenAPI schemas
- ✅ **Input/Output Schemas**: Automatically creates JSON schemas for inputs and outputs
- ✅ **Block Registry**: Auto-generates index.ts with all blocks exported

## Installation

```bash
cd generator
npm install
npm run build
```

## Usage

### Basic Usage

Generate all blocks from the Kubernetes API:

```bash
npm run generate:all
```

### Generate ConfigMap Blocks Only

```bash
npm run generate:configmaps
```

### Custom Generation

```bash
node dist/generator.js [options]
```

### Command Line Options

```
Usage: node generator.js [options]

Options:
  -o, --output <dir>           Output directory (default: ./blocks)
  --schema-url <url>           OpenAPI schema URL
  --schema-file <file>         OpenAPI schema file path
  -r, --resources <list>       Comma-separated resource filter (e.g., configmaps,pods)
  -m, --methods <list>         Comma-separated HTTP methods (e.g., GET,POST,PUT)
  -h, --help                   Show help

Examples:
  node generator.js --resources configmaps --methods GET,PUT
  node generator.js --schema-file ./schema.json --output ./blocks
  node generator.js --resources pods,services --methods GET,POST,DELETE
```

## Examples

### Generate ConfigMap Operations

```bash
node dist/generator.js --resources configmaps --methods GET,PUT,POST,DELETE
```

This generates:
- `core_v1Get.ts` - Get specific ConfigMap
- `core_v1List.ts` - List ConfigMaps
- `core_v1Create.ts` - Create ConfigMap
- `core_v1CreateOrUpdate.ts` - Create/Update ConfigMap
- `core_v1Delete.ts` - Delete ConfigMap

### Generate Pod Operations

```bash
node dist/generator.js --resources pods --methods GET,POST,DELETE
```

### Generate from Local Schema File

```bash
node dist/generator.js --schema-file ./k8s-schema.json --output ./my-blocks
```

## Generated Block Structure

Each generated block includes:

### Input Configuration
- **Path Parameters**: Extracted from URL path (e.g., `namespace`, `name`)
- **Query Parameters**: Optional parameters like `dryRun`, `fieldSelector`
- **Request Body**: For POST/PUT/PATCH operations, includes all schema fields

### Output Schema
- **Response Types**: Properly typed based on OpenAPI response schemas
- **Operation Results**: Includes operation status and result data

### HTTP Operations
- **Authentication**: Automatic Bearer token authentication
- **Error Handling**: Proper HTTP error handling with descriptive messages
- **URL Building**: Dynamic URL construction with path/query parameters

## Example Generated Block

```typescript
export const configMapGet: AppBlock = {
  name: "Get ConfigMap",
  description: "Retrieve a specific ConfigMap from a namespace",
  category: "ConfigMaps",

  inputs: {
    default: {
      config: {
        namespace: {
          name: "Namespace",
          description: "The namespace where the ConfigMap is located",
          type: "string",
          required: true,
        },
        name: {
          name: "ConfigMap Name",
          description: "The name of the ConfigMap to retrieve",
          type: "string",
          required: true,
        },
      },
      onEvent: async (input) => {
        // Generated implementation
      },
    },
  },

  outputs: {
    default: {
      name: "ConfigMap Result",
      description: "The retrieved ConfigMap object",
      type: {
        // Generated TypeScript schema
      },
    },
  },
};
```

## Schema Sources

### Default Kubernetes Schema
By default, the generator fetches the Kubernetes OpenAPI schema from:
```
https://raw.githubusercontent.com/kubernetes/kubernetes/release-1.33/api/openapi-spec/v3/api__v1_openapi.json
```

### Custom Schema
You can use any OpenAPI v3 schema:
- Remote URL: `--schema-url https://example.com/api/schema.json`
- Local file: `--schema-file ./my-schema.json`

## Customization

### Resource Filtering
Filter by resource names:
```bash
--resources configmaps,secrets,pods
```

### Method Filtering
Filter by HTTP methods:
```bash
--methods GET,POST,PUT
```

### Output Directory
Specify custom output directory:
```bash
--output ./my-custom-blocks
```

## Generated Files

The generator creates:
- Individual block files (e.g., `configMapGet.ts`)
- `index.ts` - Block registry with all exports
- TypeScript declarations and source maps

## Integration

After generation, the generated blocks are automatically included in your app through the main blocks/index.ts file:

```typescript
// main.ts
import { blocks } from './blocks/index.js';

export const app = defineApp({
  name: "Kubernetes",
  blocks,
  // ... rest of config
});
```

## Development

### Architecture

- **`SchemaParser`**: Parses OpenAPI schema and extracts operations
- **`BlockGenerator`**: Generates flow blocks from parsed operations
- **`TypeConverter`**: Converts OpenAPI schemas to TypeScript types
- **`FlowGenerator`**: Main generator orchestrator

### Templates

Block generation uses templates in `src/blockTemplate.ts`:
- Base block template with placeholders
- Method-specific templates for different HTTP operations

### Adding New Features

1. Modify the appropriate class in `src/`
2. Update templates if needed
3. Rebuild with `npm run build`
4. Test with sample schema

## Troubleshooting

### Common Issues

1. **TypeScript Errors**: Run `npm run build` to check for compilation errors
2. **Schema Fetch Errors**: Verify URL is accessible and returns valid JSON
3. **Empty Blocks**: Check resource/method filters match schema operations
4. **Duplicate Names**: The generator handles duplicate operation names automatically

### Debug Mode

For detailed output, check the console logs during generation. The generator provides progress updates and error details.