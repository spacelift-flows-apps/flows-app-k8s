import { SchemaObject } from './types.js';

export class TypeConverter {
  /**
   * Convert OpenAPI schema to TypeScript type definition
   */
  public schemaToTypeScript(schema: SchemaObject, indent = 0): string {

    if (schema.$ref) {
      // For references, just return the reference name
      const refName = schema.$ref.split('/').pop() || 'unknown';
      return this.convertRefName(refName);
    }

    switch (schema.type) {
      case 'string':
        if (schema.enum) {
          return schema.enum.map(e => `"${e}"`).join(' | ');
        }
        return 'string';

      case 'number':
      case 'integer':
        return 'number';

      case 'boolean':
        return 'boolean';

      case 'array':
        if (schema.items) {
          const itemType = this.schemaToTypeScript(schema.items, indent);
          return `${itemType}[]`;
        }
        return 'any[]';

      case 'object':
        return this.objectToTypeScript(schema, indent);

      default:
        return 'any';
    }
  }

  /**
   * Convert object schema to TypeScript interface
   */
  private objectToTypeScript(schema: SchemaObject, indent = 0): string {
    const indentStr = '  '.repeat(indent);
    const nextIndentStr = '  '.repeat(indent + 1);

    if (!schema.properties) {
      if (schema.additionalProperties) {
        if (typeof schema.additionalProperties === 'boolean') {
          return 'Record<string, any>';
        }
        const valueType = this.schemaToTypeScript(schema.additionalProperties, indent);
        return `Record<string, ${valueType}>`;
      }
      return 'Record<string, any>';
    }

    const lines = ['{'];
    
    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      const isRequired = schema.required?.includes(propName) || false;
      const optional = isRequired ? '' : '?';
      const propType = this.schemaToTypeScript(propSchema, indent + 1);
      const description = propSchema.description ? `\n${nextIndentStr}/** ${propSchema.description} */` : '';
      
      lines.push(`${description}${nextIndentStr}${propName}${optional}: ${propType};`);
    }

    if (schema.additionalProperties && typeof schema.additionalProperties !== 'boolean') {
      const valueType = this.schemaToTypeScript(schema.additionalProperties, indent + 1);
      lines.push(`${nextIndentStr}[key: string]: ${valueType};`);
    }

    lines.push(`${indentStr}}`);
    return lines.join('\n' + indentStr);
  }

  /**
   * Convert schema to flow input config format
   */
  public schemaToInputConfig(schema: SchemaObject, fieldName: string): string {
    const baseConfig = {
      name: this.humanizeName(fieldName),
      description: (schema.description || `${this.humanizeName(fieldName)} parameter`).replace(/`/g, '\\`'),
      required: false, // Will be set by caller based on required array
    };

    let typeConfig: any;

    switch (schema.type) {
      case 'string':
        if (schema.enum) {
          typeConfig = {
            type: 'string',
            enum: schema.enum
          };
        } else {
          typeConfig = { type: 'string' };
        }
        break;

      case 'number':
      case 'integer':
        typeConfig = { type: 'number' };
        break;

      case 'boolean':
        typeConfig = { type: 'boolean' };
        break;

      case 'array':
        typeConfig = {
          type: 'array',
          items: schema.items ? this.schemaToSimpleType(schema.items) : { type: 'string' }
        };
        break;

      case 'object':
        if (schema.additionalProperties) {
          typeConfig = {
            type: 'object',
            additionalProperties: typeof schema.additionalProperties === 'boolean' 
              ? { type: 'string' }
              : this.schemaToSimpleType(schema.additionalProperties)
          };
        } else if (schema.properties) {
          typeConfig = this.objectSchemaToInputType(schema);
        } else {
          typeConfig = {
            type: 'object',
            additionalProperties: { type: 'string' }
          };
        }
        break;

      default:
        typeConfig = { type: 'string' };
    }

    return `{
  name: "${baseConfig.name}",
  description: \`${baseConfig.description}\`,
  type: ${JSON.stringify(typeConfig, null, 2).replace(/\n/g, '\n  ')},
  required: ${baseConfig.required},
}`;
  }

  /**
   * Convert object schema to input type format
   */
  private objectSchemaToInputType(schema: SchemaObject): any {
    if (!schema.properties) {
      return {
        type: 'object',
        additionalProperties: { type: 'string' }
      };
    }

    const properties: any = {};
    const required = schema.required || [];

    for (const [propName, propSchema] of Object.entries(schema.properties)) {
      properties[propName] = this.schemaToSimpleType(propSchema);
    }

    return {
      type: 'object',
      properties,
      required
    };
  }

  /**
   * Convert schema to simple type object (for nested schemas)
   */
  private schemaToSimpleType(schema: SchemaObject): any {
    switch (schema.type) {
      case 'string':
        return schema.enum ? { type: 'string', enum: schema.enum } : { type: 'string' };
      case 'number':
      case 'integer':
        return { type: 'number' };
      case 'boolean':
        return { type: 'boolean' };
      case 'array':
        return {
          type: 'array',
          items: schema.items ? this.schemaToSimpleType(schema.items) : { type: 'string' }
        };
      case 'object':
        if (schema.additionalProperties) {
          return {
            type: 'object',
            additionalProperties: typeof schema.additionalProperties === 'boolean'
              ? { type: 'string' }
              : this.schemaToSimpleType(schema.additionalProperties)
          };
        }
        return { type: 'object' };
      default:
        return { type: 'string' };
    }
  }

  /**
   * Convert reference name to TypeScript interface name
   */
  private convertRefName(refName: string): string {
    // Convert from k8s style names to PascalCase
    return refName
      .split('.')
      .pop() || refName;
  }

  /**
   * Convert field name to human readable label
   */
  private humanizeName(fieldName: string): string {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/^\s+/, '')
      .trim();
  }
}