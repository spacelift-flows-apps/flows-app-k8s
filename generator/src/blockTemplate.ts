// Template for generating flow blocks from OpenAPI operations

export const blockTemplate = `import { AppBlock, events } from "@slflows/sdk/v1";

export const {{blockName}}: AppBlock = {
  name: "{{displayName}}",
  description: \`{{description}}\`,
  category: "{{category}}",

  inputs: {
    default: {
      config: {
{{inputConfig}}
      },
      onEvent: async (input) => {
{{extractInputs}}
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

{{buildUrl}}
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "{{httpMethod}}",
          headers: {
            "Authorization": \`Bearer \${apiToken}\`,
            "Content-Type": "application/json",
          },{{requestBody}}
        });

        if (!response.ok) {
          let errorDetails = '';
          try {
            const errorResponse = await response.text();
            errorDetails = errorResponse;
          } catch (e) {
            errorDetails = 'Unable to read error response';
          }
          throw new Error(\`Failed to {{operationDescription}}: \${response.status} \${response.statusText}. Response: \${errorDetails}\`);
        }

{{handleResponse}}
        
        await events.emit({{emitData}});
      },
    },
  },

  outputs: {
    default: {
      name: "{{outputName}}",
      description: \`{{outputDescription}}\`,
      default: true,
      type: {{outputType}},
    },
  },
};`;

export const methodTemplates = {
  GET: {
    requestBody: '',
    handleResponse: '        const result = await response.json();',
    emitData: 'result',
    operationDescription: 'retrieve data'
  },
  POST: {
    requestBody: '\n          body: JSON.stringify(requestPayload),',
    handleResponse: '        const result = await response.json();',
    emitData: '{\n            result,\n            operation: "created"\n          }',
    operationDescription: 'create resource'
  },
  PUT: {
    requestBody: '\n          body: JSON.stringify(requestPayload),',
    handleResponse: '        const result = await response.json();',
    emitData: '{\n            result,\n            operation: response.status === 201 ? "created" : "updated"\n          }',
    operationDescription: 'create/update resource'
  },
  DELETE: {
    requestBody: '',
    handleResponse: '        const result = response.status === 204 ? { deleted: true } : await response.json();',
    emitData: '{\n            result,\n            operation: "deleted"\n          }',
    operationDescription: 'delete resource'
  },
  PATCH: {
    requestBody: '\n          body: JSON.stringify(requestPayload),',
    handleResponse: '        const result = await response.json();',
    emitData: '{\n            result,\n            operation: "updated"\n          }',
    operationDescription: 'update resource'
  },
  // Special templates for proxy operations
  POST_PROXY: {
    requestBody: '',
    handleResponse: '        const result = await response.text();',
    emitData: '{\n            result,\n            operation: "proxy_request"\n          }',
    operationDescription: 'proxy request'
  },
  PUT_PROXY: {
    requestBody: '',
    handleResponse: '        const result = await response.text();',
    emitData: '{\n            result,\n            operation: "proxy_request"\n          }',
    operationDescription: 'proxy request'
  },
  PATCH_PROXY: {
    requestBody: '',
    handleResponse: '        const result = await response.text();',
    emitData: '{\n            result,\n            operation: "proxy_request"\n          }',
    operationDescription: 'proxy request'
  }
} as const;