// Core types for the OpenAPI schema generator

export interface OpenAPISchema {
  openapi: string;
  info: {
    title: string;
    version: string;
  };
  paths: Record<string, PathItem>;
  components?: {
    schemas?: Record<string, SchemaObject>;
  };
}

export interface PathItem {
  get?: Operation;
  post?: Operation;
  put?: Operation;
  delete?: Operation;
  patch?: Operation;
}

export interface Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Parameter[];
  requestBody?: RequestBody;
  responses: Record<string, Response>;
}

export interface Parameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  description?: string;
  required?: boolean;
  schema: SchemaObject;
}

export interface RequestBody {
  description?: string;
  content: Record<string, MediaType>;
  required?: boolean;
}

export interface MediaType {
  schema: SchemaObject;
}

export interface Response {
  description: string;
  content?: Record<string, MediaType>;
}

export interface SchemaObject {
  type?: string;
  format?: string;
  description?: string;
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  required?: string[];
  additionalProperties?: boolean | SchemaObject;
  $ref?: string;
  enum?: any[];
  allOf?: SchemaObject[];
  oneOf?: SchemaObject[];
  anyOf?: SchemaObject[];
}

// Generator-specific types

export interface GeneratedBlock {
  name: string;
  fileName: string;
  content: string;
  category: string;
  httpMethod: string;
  path: string;
}

export interface BlockGenerationConfig {
  resourceName: string;
  operation: Operation;
  path: string;
  method: string;
  pathParams: Parameter[];
  queryParams: Parameter[];
  requestBodySchema?: SchemaObject;
  responseSchema?: SchemaObject;
}

export interface GeneratorOptions {
  outputDir: string;
  schemaUrl?: string;
  schemaFile?: string;
  resourceFilter?: string[];
  methodFilter?: string[];
}