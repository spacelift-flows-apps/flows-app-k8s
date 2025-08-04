import { BlockGenerationConfig, GeneratedBlock } from './types.js';
import { TypeConverter } from './typeConverter.js';
import { blockTemplate, methodTemplates } from './blockTemplate.js';

export class BlockGenerator {
  private typeConverter: TypeConverter;

  constructor() {
    this.typeConverter = new TypeConverter();
  }

  /**
   * Generate a flow block from a block configuration
   */
  public generateBlock(config: BlockGenerationConfig): GeneratedBlock {
    const blockName = this.generateBlockName(config);
    const fileName = this.generateFileName(blockName);
    const content = this.generateBlockContent(config, blockName);

    return {
      name: blockName,
      fileName,
      content,
      category: config.resourceName,
      httpMethod: config.method,
      path: config.path
    };
  }

  /**
   * Generate block name from configuration
   */
  private generateBlockName(config: BlockGenerationConfig): string {
    const method = config.method.toLowerCase();
    const resourceName = this.extractResourceNameFromPath(config.path);
    const isNamespaced = config.path.includes('/namespaces/{namespace}/');
    const isSpecificResource = config.path.includes('{name}') || config.path.includes('{id}');
    const isWatch = config.path.includes('/watch/');
    
    // Build action name
    let action = '';
    switch (method) {
      case 'get':
        if (isSpecificResource) {
          action = 'Get';
        } else {
          action = 'List';
        }
        break;
      case 'post':
        action = 'Create';
        break;
      case 'put':
        action = 'CreateOrUpdate';
        break;
      case 'delete':
        action = 'Delete';
        break;
      case 'patch':
        action = 'Update';
        break;
      default:
        action = this.capitalize(method);
    }

    // Handle watch operations
    if (isWatch) {
      action = `Watch${action}`;
    }

    // Handle subresources
    const subresource = this.extractSubresource(config.path);
    if (subresource) {
      const subresourceName = this.capitalize(subresource);
      action = `${action}${subresourceName}`;
    }

    // Build the base name: Action + Resource
    let baseName = `${action}${resourceName}`;
    
    // Add namespace context for namespaced resources
    if (isNamespaced) {
      baseName += 'Namespaced';
    }
    
    return baseName;
  }

  /**
   * Extract resource name from path more intelligently
   */
  private extractResourceNameFromPath(path: string): string {
    const segments = path.split('/').filter(s => s && !s.startsWith('{'));
    
    // Remove api, version segments, and other non-resource segments
    const filtered = segments.filter(s => 
      s !== 'api' && 
      !s.match(/^v\d+/) && 
      s !== 'watch' &&
      s !== 'namespaces'
    );
    
    if (filtered.length > 0) {
      // Get the main resource name - it's usually the first meaningful segment
      let resourceName = filtered[0];
      
      // Special handling for certain paths
      if (path.includes('/namespaces/{namespace}/')) {
        // For namespaced resources, find the resource after the namespace segment
        const namespacedIndex = segments.indexOf('namespaces');
        if (namespacedIndex >= 0 && namespacedIndex + 2 < segments.length) {
          const resourceSegment = segments[namespacedIndex + 2];
          if (resourceSegment && !resourceSegment.startsWith('{')) {
            resourceName = resourceSegment;
          }
        }
      }
      
      return this.capitalize(this.singularize(resourceName));
    }
    
    return 'Resource';
  }

  /**
   * Convert plural to singular (basic implementation)
   */
  private singularize(word: string): string {
    // Handle common Kubernetes resource plurals
    const pluralMappings: Record<string, string> = {
      'configmaps': 'configmap',
      'secrets': 'secret',
      'services': 'service',
      'pods': 'pod',
      'nodes': 'node',
      'namespaces': 'namespace',
      'endpoints': 'endpoint',
      'events': 'event',
      'persistentvolumes': 'persistentvolume',
      'persistentvolumeclaims': 'persistentvolumeclaim',
      'resourcequotas': 'resourcequota',
      'limitranges': 'limitrange',
      'serviceaccounts': 'serviceaccount',
      'replicationcontrollers': 'replicationcontroller',
      'podtemplates': 'podtemplate',
      'componentstatuses': 'componentstatus'
    };

    const lowerWord = word.toLowerCase();
    if (pluralMappings[lowerWord]) {
      return pluralMappings[lowerWord];
    }

    // Basic pluralization rules
    if (word.endsWith('ies') && word.length > 3) {
      return word.slice(0, -3) + 'y';
    }
    if (word.endsWith('es') && word.length > 2) {
      return word.slice(0, -2);
    }
    if (word.endsWith('s') && word.length > 1) {
      return word.slice(0, -1);
    }
    
    return word;
  }

  /**
   * Generate file name from block name
   */
  private generateFileName(blockName: string): string {
    return `${blockName}.ts`;
  }

  /**
   * Generate the complete block content
   */
  private generateBlockContent(config: BlockGenerationConfig, blockName: string): string {
    const displayName = this.generateDisplayName(config);
    const description = config.operation.description || config.operation.summary || `${config.method} operation for ${config.resourceName}`;
    const category = config.resourceName;
    
    // Generate input configuration
    const inputConfig = this.generateInputConfig(config);
    const extractInputs = this.generateInputExtraction(config);
    const buildUrl = this.generateUrlBuilding(config);
    const requestPayload = this.generateRequestPayload(config);
    
    // Get method-specific template data
    const methodTemplate = methodTemplates[config.method as keyof typeof methodTemplates] || methodTemplates.GET;
    
    // Generate output configuration
    const outputName = this.generateOutputName(config);
    const outputDescription = this.generateOutputDescription(config);
    const outputType = this.generateOutputType(config);

    // Replace template variables
    let content = blockTemplate
      .replace(/{{blockName}}/g, blockName)
      .replace(/{{displayName}}/g, displayName)
      .replace(/{{description}}/g, description)
      .replace(/{{category}}/g, category)
      .replace(/{{inputConfig}}/g, inputConfig)
      .replace(/{{extractInputs}}/g, extractInputs)
      .replace(/{{buildUrl}}/g, buildUrl)
      .replace(/{{httpMethod}}/g, config.method)
      .replace(/{{requestBody}}/g, methodTemplate.requestBody)
      .replace(/{{handleResponse}}/g, methodTemplate.handleResponse)
      .replace(/{{emitData}}/g, methodTemplate.emitData)
      .replace(/{{operationDescription}}/g, methodTemplate.operationDescription)
      .replace(/{{outputName}}/g, outputName)
      .replace(/{{outputDescription}}/g, outputDescription)
      .replace(/{{outputType}}/g, outputType);

    // Add request payload generation if needed
    if (config.requestBodySchema && (config.method === 'POST' || config.method === 'PUT' || config.method === 'PATCH')) {
      const payloadCode = '\n' + requestPayload;
      content = content.replace(buildUrl, buildUrl + payloadCode);
    }

    return content;
  }

  /**
   * Generate display name for the block
   */
  private generateDisplayName(config: BlockGenerationConfig): string {
    const method = config.method;
    const resourceName = this.extractResourceNameFromPath(config.path);
    const isNamespaced = config.path.includes('/namespaces/{namespace}/');
    const isSpecificResource = config.path.includes('{name}') || config.path.includes('{id}');
    const isWatch = config.path.includes('/watch/');
    
    // Build descriptive name
    let actionName = '';
    switch (method) {
      case 'GET':
        if (isSpecificResource) {
          actionName = 'Get';
        } else {
          actionName = 'List';
        }
        break;
      case 'POST':
        actionName = 'Create';
        break;
      case 'PUT':
        actionName = 'Create or update';
        break;
      case 'DELETE':
        actionName = 'Delete';
        break;
      case 'PATCH':
        actionName = 'Update';
        break;
      default:
        actionName = method;
    }

    // Handle special operations
    if (isWatch) {
      actionName = `Watch ${actionName.toLowerCase()}`;
    }

    // Handle subresources
    const subresource = this.extractSubresource(config.path);
    if (subresource) {
      switch (subresource) {
        case 'status':
          actionName = `${actionName} status of`;
          break;
        case 'scale':
          actionName = `${actionName} scale of`;
          break;
        case 'log':
          actionName = 'Get logs from';
          break;
        case 'exec':
          actionName = 'Execute command in';
          break;
        case 'attach':
          actionName = 'Attach to';
          break;
        case 'portforward':
          actionName = 'Port forward to';
          break;
        case 'proxy':
          actionName = 'Proxy to';
          break;
        case 'binding':
          actionName = 'Bind';
          break;
        case 'eviction':
          actionName = 'Evict';
          break;
        case 'token':
          actionName = 'Create token for';
          break;
        case 'finalize':
          actionName = 'Finalize';
          break;
        default:
          actionName = `${actionName} ${subresource} of`;
      }
    }

    // Use the already singularized resource name and make it lowercase
    const singularResource = this.singularize(resourceName).toLowerCase();
    
    // Build the full name
    let fullName = `${actionName} ${singularResource}`;
    
    if (isNamespaced) {
      fullName += ' (namespaced)';
    }

    return this.capitalize(fullName);
  }

  /**
   * Extract subresource from path
   */
  private extractSubresource(path: string): string | null {
    const segments = path.split('/');
    
    // Look for subresources after the resource name parameter (like {name} or {id})
    // Subresources come after the actual resource instance, not namespace
    for (let i = 0; i < segments.length - 1; i++) {
      const segment = segments[i];
      // Only consider resource name parameters, not namespace parameters
      if ((segment === '{name}' || segment === '{id}') && i + 1 < segments.length) {
        const nextSegment = segments[i + 1];
        if (nextSegment && !nextSegment.startsWith('{')) {
          return nextSegment;
        }
      }
    }
    
    return null;
  }

  /**
   * Generate input configuration for the block
   */
  private generateInputConfig(config: BlockGenerationConfig): string {
    const inputs: string[] = [];

    // Add path parameters
    for (const param of config.pathParams) {
      const inputConfig = this.typeConverter.schemaToInputConfig(param.schema, param.name);
      const lines = inputConfig.split('\n');
      lines[lines.length - 2] = lines[lines.length - 2].replace('required: false', `required: ${param.required || true}`);
      inputs.push(`        ${param.name}: ${lines.join('\n        ')},`);
    }

    // Add query parameters
    for (const param of config.queryParams) {
      const inputConfig = this.typeConverter.schemaToInputConfig(param.schema, param.name);
      const lines = inputConfig.split('\n');
      lines[lines.length - 2] = lines[lines.length - 2].replace('required: false', `required: ${param.required || false}`);
      inputs.push(`        ${param.name}: ${lines.join('\n        ')},`);
    }

    // Add request body fields for POST/PUT/PATCH
    if (config.requestBodySchema && (config.method === 'POST' || config.method === 'PUT' || config.method === 'PATCH')) {
      inputs.push(...this.generateRequestBodyInputs(config.requestBodySchema));
    }

    return inputs.join('\n');
  }

  /**
   * Generate request body inputs from schema
   */
  private generateRequestBodyInputs(schema: any): string[] {
    const inputs: string[] = [];

    if (schema.properties) {
      for (const [propName, propSchema] of Object.entries(schema.properties)) {
        const inputConfig = this.typeConverter.schemaToInputConfig(propSchema as any, propName);
        const isRequired = schema.required?.includes(propName) || false;
        const lines = inputConfig.split('\n');
        lines[lines.length - 2] = lines[lines.length - 2].replace('required: false', `required: ${isRequired}`);
        inputs.push(`        ${propName}: ${lines.join('\n        ')},`);
      }
    }

    return inputs;
  }

  /**
   * Generate input extraction code
   */
  private generateInputExtraction(config: BlockGenerationConfig): string {
    const extractions: string[] = [];
    const allParams = [...config.pathParams, ...config.queryParams];
    
    if (allParams.length > 0) {
      const paramNames = allParams.map(p => this.sanitizeVariableName(p.name));
      extractions.push(`        const { ${paramNames.join(', ')} } = input.event.inputConfig;`);
    }

    // Add request body extraction for POST/PUT/PATCH
    if (config.requestBodySchema && (config.method === 'POST' || config.method === 'PUT' || config.method === 'PATCH')) {
      if (config.requestBodySchema.properties) {
        const bodyFields = Object.keys(config.requestBodySchema.properties).map(f => this.sanitizeVariableName(f));
        if (bodyFields.length > 0) {
          extractions.push(`        const { ${bodyFields.join(', ')} } = input.event.inputConfig;`);
        }
      }
    }

    return extractions.join('\n');
  }

  /**
   * Sanitize variable names to avoid JavaScript keywords
   */
  private sanitizeVariableName(name: string): string {
    const jsKeywords = [
      'continue', 'break', 'return', 'function', 'var', 'let', 'const',
      'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
      'try', 'catch', 'finally', 'throw', 'class', 'extends', 'import',
      'export', 'await', 'async', 'yield', 'new', 'this', 'super'
    ];
    
    if (jsKeywords.includes(name)) {
      return `${name}: ${name}Param`;
    }
    
    return name;
  }

  /**
   * Generate URL building code
   */
  private generateUrlBuilding(config: BlockGenerationConfig): string {
    let urlTemplate = config.path;
    
    // Replace path parameters
    for (const param of config.pathParams) {
      const varName = this.getVariableName(param.name);
      urlTemplate = urlTemplate.replace(`{${param.name}}`, `\${${varName}}`);
    }

    let urlCode = `        const baseUrl = \`\${apiServerUrl}${urlTemplate}\`;`;

    // Add query parameters if any
    if (config.queryParams.length > 0) {
      urlCode += '\n        const queryParams = new URLSearchParams();';
      for (const param of config.queryParams) {
        const varName = this.getVariableName(param.name);
        urlCode += `\n        if (${varName} !== undefined) queryParams.append('${param.name}', String(${varName}));`;
      }
      urlCode += '\n        const queryString = queryParams.toString();';
      urlCode += '\n        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;';
    } else {
      urlCode += '\n        const url = baseUrl;';
    }

    return urlCode;
  }

  /**
   * Get the variable name to use in generated code (accounting for sanitization)
   */
  private getVariableName(paramName: string): string {
    const jsKeywords = [
      'continue', 'break', 'return', 'function', 'var', 'let', 'const',
      'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
      'try', 'catch', 'finally', 'throw', 'class', 'extends', 'import',
      'export', 'await', 'async', 'yield', 'new', 'this', 'super'
    ];
    
    if (jsKeywords.includes(paramName)) {
      return `${paramName}Param`;
    }
    
    return paramName;
  }

  /**
   * Generate request payload building code
   */
  private generateRequestPayload(config: BlockGenerationConfig): string {
    if (!config.requestBodySchema || (config.method !== 'POST' && config.method !== 'PUT' && config.method !== 'PATCH')) {
      return '';
    }

    const lines: string[] = ['        const requestPayload: any = {};'];

    if (config.requestBodySchema.properties) {
      for (const [propName] of Object.entries(config.requestBodySchema.properties)) {
        const isRequired = config.requestBodySchema.required?.includes(propName) || false;
        const varName = this.getVariableName(propName);
        
        if (isRequired) {
          lines.push(`        requestPayload.${propName} = ${varName};`);
        } else {
          lines.push(`        if (${varName} !== undefined) requestPayload.${propName} = ${varName};`);
        }
      }
    }

    return lines.join('\n');
  }

  /**
   * Generate output name
   */
  private generateOutputName(config: BlockGenerationConfig): string {
    switch (config.method) {
      case 'GET':
        return config.path.includes('{name}') ? `${config.resourceName} Details` : `${config.resourceName} List`;
      case 'POST':
        return `Created ${config.resourceName}`;
      case 'PUT':
        return `${config.resourceName} Result`;
      case 'DELETE':
        return `Delete Result`;
      case 'PATCH':
        return `Updated ${config.resourceName}`;
      default:
        return `${config.resourceName} Result`;
    }
  }

  /**
   * Generate output description
   */
  private generateOutputDescription(config: BlockGenerationConfig): string {
    switch (config.method) {
      case 'GET':
        return config.path.includes('{name}') 
          ? `The retrieved ${config.resourceName} object`
          : `List of ${config.resourceName} objects`;
      case 'POST':
        return `The created ${config.resourceName} object`;
      case 'PUT':
        return `The created or updated ${config.resourceName} object`;
      case 'DELETE':
        return `Result of the delete operation`;
      case 'PATCH':
        return `The updated ${config.resourceName} object`;
      default:
        return `Result of the ${config.method} operation`;
    }
  }

  /**
   * Generate output type definition
   */
  private generateOutputType(config: BlockGenerationConfig): string {
    if (config.responseSchema) {
      // Generate proper JSON Schema format for flow blocks
      return this.schemaToFlowOutputType(config.responseSchema);
    }

    // Default output type
    return `{
        type: "object",
        properties: {
          result: { type: "object" },
          operation: { type: "string" }
        },
        required: ["result"]
      }`;
  }

  /**
   * Convert schema to flow output type format
   */
  private schemaToFlowOutputType(schema: any): string {
    if (schema.type === 'object' && schema.properties) {
      const properties: string[] = [];
      
      for (const [propName, propSchema] of Object.entries(schema.properties)) {
        const prop = propSchema as any;
        const propType = this.convertSchemaToFlowType(prop);
        properties.push(`          ${propName}: ${propType}`);
      }

      const required = schema.required ? `["${schema.required.join('", "')}"]` : '[]';

      return `{
        type: "object",
        properties: {
${properties.join(',\n')}
        },
        required: ${required}
      }`;
    }

    return `{
        type: "object",
        properties: {
          result: { type: "object" }
        },
        required: ["result"]
      }`;
  }

  /**
   * Convert individual schema property to flow type
   */
  private convertSchemaToFlowType(schema: any): string {
    switch (schema.type) {
      case 'string':
        return '{ type: "string" }';
      case 'number':
      case 'integer':
        return '{ type: "number" }';
      case 'boolean':
        return '{ type: "boolean" }';
      case 'array':
        if (schema.items) {
          const itemType = this.convertSchemaToFlowType(schema.items);
          return `{ type: "array", items: ${itemType} }`;
        }
        return '{ type: "array", items: { type: "string" } }';
      case 'object':
        if (schema.additionalProperties) {
          const valueType = typeof schema.additionalProperties === 'boolean' 
            ? '{ type: "string" }'
            : this.convertSchemaToFlowType(schema.additionalProperties);
          return `{ type: "object", additionalProperties: ${valueType} }`;
        }
        return '{ type: "object" }';
      default:
        return '{ type: "string" }';
    }
  }

  /**
   * Capitalize first letter
   */
  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}