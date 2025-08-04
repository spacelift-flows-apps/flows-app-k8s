import { 
  OpenAPISchema, 
  Operation, 
  Parameter, 
  SchemaObject, 
  BlockGenerationConfig 
} from './types.js';

export class SchemaParser {
  private schema: OpenAPISchema;
  private resolvedSchemas: Map<string, SchemaObject> = new Map();

  constructor(schema: OpenAPISchema) {
    this.schema = schema;
    this.resolveSchemaReferences();
  }

  /**
   * Resolve all $ref references in the schema
   */
  private resolveSchemaReferences(): void {
    if (this.schema.components?.schemas) {
      for (const [name, schemaObj] of Object.entries(this.schema.components.schemas)) {
        this.resolvedSchemas.set(`#/components/schemas/${name}`, schemaObj);
      }
    }
  }

  /**
   * Resolve a schema reference to the actual schema object
   */
  public resolveSchema(schema: SchemaObject): SchemaObject {
    if (schema.$ref) {
      const resolved = this.resolvedSchemas.get(schema.$ref);
      if (!resolved) {
        throw new Error(`Cannot resolve schema reference: ${schema.$ref}`);
      }
      return resolved;
    }
    return schema;
  }

  /**
   * Extract all operations that match the given filters
   */
  public extractOperations(
    resourceFilter?: string[], 
    methodFilter?: string[]
  ): BlockGenerationConfig[] {
    const configs: BlockGenerationConfig[] = [];

    for (const [path, pathItem] of Object.entries(this.schema.paths)) {
      // Skip watch endpoints
      if (path.includes('/watch/')) {
        continue;
      }

      // Skip cluster-wide GET endpoints for resources that have namespaced equivalents
      if (this.shouldSkipClusterWideGetEndpoint(path)) {
        continue;
      }

      // Skip if resource filter is specified and path doesn't match
      if (resourceFilter && !this.matchesResourceFilter(path, resourceFilter)) {
        continue;
      }

      const methods = ['get', 'post', 'put', 'delete', 'patch'] as const;
      
      for (const method of methods) {
        const operation = pathItem[method];
        if (!operation) continue;

        // Skip if method filter is specified and method doesn't match
        if (methodFilter && !methodFilter.includes(method.toUpperCase())) {
          continue;
        }

        const config = this.createBlockConfig(path, method, operation);
        if (config) {
          configs.push(config);
        }
      }
    }

    return configs;
  }

  /**
   * Check if a path matches any of the resource filters
   */
  private matchesResourceFilter(path: string, resourceFilter: string[]): boolean {
    return resourceFilter.some(filter => 
      path.toLowerCase().includes(filter.toLowerCase())
    );
  }

  /**
   * Create a block configuration from an operation
   */
  private createBlockConfig(
    path: string, 
    method: string, 
    operation: Operation
  ): BlockGenerationConfig | null {
    try {
      const resourceName = this.extractResourceName(path, operation);
      
      // Get explicit path parameters and infer missing ones
      const explicitPathParams = this.extractPathParameters(operation);
      const inferredPathParams = this.inferPathParametersFromPath(path);
      
      // Merge, giving preference to explicit parameters
      const pathParamMap = new Map<string, Parameter>();
      
      // Add inferred parameters first
      for (const param of inferredPathParams) {
        pathParamMap.set(param.name, param);
      }
      
      // Override with explicit parameters
      for (const param of explicitPathParams) {
        pathParamMap.set(param.name, param);
      }
      
      const pathParams = Array.from(pathParamMap.values());
      const queryParams = this.extractQueryParameters(operation);
      const requestBodySchema = this.extractRequestBodySchema(operation);
      const responseSchema = this.extractResponseSchema(operation);

      return {
        resourceName,
        operation,
        path,
        method: method.toUpperCase(),
        pathParams,
        queryParams,
        requestBodySchema,
        responseSchema
      };
    } catch (error) {
      console.warn(`Failed to create block config for ${method.toUpperCase()} ${path}:`, error);
      return null;
    }
  }

  /**
   * Extract resource name from path and operation
   */
  private extractResourceName(path: string, operation: Operation): string {
    // Extract from path segments - ignore tags as they're too generic (e.g., "core_v1")
    const segments = path.split('/').filter(s => s && !s.startsWith('{'));
    
    // Special case: API resource listing (e.g., /api/v1/)
    if (path.match(/^\/api\/v\d+\/?$/)) {
      return 'ApiResources';
    }
    
    // Special case: namespace operations (e.g., /api/v1/namespaces)
    if (path.match(/^\/api\/v\d+\/namespaces(?:\/\{name\})?(?:\/\w+)?$/)) {
      return 'Namespaces';
    }
    
    // For namespaced resources, find the main resource type
    if (path.includes('/namespaces/{namespace}/')) {
      const namespacedIndex = segments.indexOf('namespaces');
      if (namespacedIndex >= 0 && namespacedIndex + 1 < segments.length) {
        const resourceSegment = segments[namespacedIndex + 1];
        if (resourceSegment && !resourceSegment.startsWith('{')) {
          // This is the main resource type (e.g., 'pods', 'persistentvolumeclaims')
          return this.capitalizeFirst(resourceSegment);
        }
      }
    }
    
    // For non-namespaced resources, find the main resource after api/version
    const filtered = segments.filter(s => 
      s !== 'api' && 
      !s.match(/^v\d+/) && 
      s !== 'watch' &&
      s !== 'namespaces'
    );
    
    if (filtered.length > 0) {
      // Get the main resource name - it's usually the first meaningful segment
      return this.capitalizeFirst(filtered[0]);
    }

    // Fallback to tags if path parsing fails
    if (operation.tags && operation.tags.length > 0) {
      return operation.tags[0];  
    }

    return 'UnknownResource';
  }

  /**
   * Extract path parameters from operation
   */
  private extractPathParameters(operation: Operation): Parameter[] {
    const pathParams: Parameter[] = [];
    
    // Get explicit path parameters from operation
    if (operation.parameters) {
      pathParams.push(...operation.parameters.filter(param => param.in === 'path'));
    }
    
    return pathParams;
  }

  /**
   * Infer path parameters from path template
   */
  private inferPathParametersFromPath(path: string): Parameter[] {
    const paramMatches = path.match(/\{([^}]+)\}/g);
    if (!paramMatches) return [];
    
    return paramMatches.map(match => {
      const paramName = match.slice(1, -1); // Remove { }
      return {
        name: paramName,
        in: 'path' as const,
        required: true,
        description: `Path parameter: ${paramName}`,
        schema: { type: 'string' }
      };
    });
  }

  /**
   * Extract query parameters from operation
   */
  private extractQueryParameters(operation: Operation): Parameter[] {
    if (!operation.parameters) return [];
    
    return operation.parameters.filter(param => param.in === 'query');
  }

  /**
   * Extract request body schema from operation
   */
  private extractRequestBodySchema(operation: Operation): SchemaObject | undefined {
    if (!operation.requestBody || !operation.requestBody.content) {
      return undefined;
    }

    // Look for JSON content type first
    const jsonContent = operation.requestBody.content['application/json'];
    if (jsonContent) {
      return this.resolveSchema(jsonContent.schema);
    }

    // Fall back to first available content type
    const firstContent = Object.values(operation.requestBody.content)[0];
    if (firstContent) {
      return this.resolveSchema(firstContent.schema);
    }

    return undefined;
  }

  /**
   * Extract response schema from operation (looks for 200/201 responses)
   */
  private extractResponseSchema(operation: Operation): SchemaObject | undefined {
    // Try successful response codes
    const successCodes = ['200', '201', '202'];
    
    for (const code of successCodes) {
      const response = operation.responses[code];
      if (response?.content) {
        const jsonContent = response.content['application/json'];
        if (jsonContent) {
          return this.resolveSchema(jsonContent.schema);
        }
      }
    }

    return undefined;
  }

  /**
   * Check if a cluster-wide GET endpoint should be skipped because it has a namespaced equivalent
   */
  private shouldSkipClusterWideGetEndpoint(path: string): boolean {
    // Only check GET endpoints that are cluster-wide (not namespaced)
    if (path.includes('/namespaces/{namespace}/') || path.includes('/namespaces/{name}')) {
      return false; // This is already namespaced, don't skip
    }

    // Check if this is a cluster-wide resource listing endpoint
    const clusterWideListPatterns = [
      /^\/api\/v\d+\/configmaps$/,
      /^\/api\/v\d+\/secrets$/,
      /^\/api\/v\d+\/services$/,
      /^\/api\/v\d+\/pods$/,
      /^\/api\/v\d+\/endpoints$/,
      /^\/api\/v\d+\/events$/,
      /^\/api\/v\d+\/persistentvolumeclaims$/,
      /^\/api\/v\d+\/resourcequotas$/,
      /^\/api\/v\d+\/limitranges$/,
      /^\/api\/v\d+\/serviceaccounts$/,
      /^\/api\/v\d+\/replicationcontrollers$/,
      /^\/api\/v\d+\/podtemplates$/
    ];

    // Skip if this path matches any cluster-wide listing pattern
    return clusterWideListPatterns.some(pattern => pattern.test(path));
  }

  /**
   * Get schema definitions for reference
   */
  public getSchemaDefinitions(): Record<string, SchemaObject> {
    return this.schema.components?.schemas || {};
  }

  /**
   * Utility function to capitalize first letter
   */
  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}