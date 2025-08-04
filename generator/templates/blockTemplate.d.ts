export declare const blockTemplate = "import { AppBlock, events } from \"@slflows/sdk/v1\";\n\nexport const {{blockName}}: AppBlock = {\n  name: \"{{displayName}}\",\n  description: \"{{description}}\",\n  category: \"{{category}}\",\n\n  inputs: {\n    default: {\n      config: {\n{{inputConfig}}\n      },\n      onEvent: async (input) => {\n{{extractInputs}}\n        const apiToken = input.app.config.apiToken as string;\n        const apiServerUrl = input.app.config.apiServerUrl as string;\n\n{{buildUrl}}\n        \n        const response = await fetch(url, {\n          method: \"{{httpMethod}}\",\n          headers: {\n            \"Authorization\": `Bearer ${apiToken}`,\n            \"Content-Type\": \"application/json\",\n          },{{requestBody}}\n        });\n\n        if (!response.ok) {\n          throw new Error(`Failed to {{operationDescription}}: ${response.status} ${response.statusText}`);\n        }\n\n{{handleResponse}}\n        \n        await events.emit({{emitData}});\n      },\n    },\n  },\n\n  outputs: {\n    default: {\n      name: \"{{outputName}}\",\n      description: \"{{outputDescription}}\",\n      default: true,\n      type: {{outputType}},\n    },\n  },\n};";
export declare const methodTemplates: {
    readonly GET: {
        readonly requestBody: "";
        readonly handleResponse: "        const result = await response.json();";
        readonly emitData: "result";
        readonly operationDescription: "retrieve data";
    };
    readonly POST: {
        readonly requestBody: "\n          body: JSON.stringify(requestPayload),";
        readonly handleResponse: "        const result = await response.json();";
        readonly emitData: "{\n            result,\n            operation: \"created\"\n          }";
        readonly operationDescription: "create resource";
    };
    readonly PUT: {
        readonly requestBody: "\n          body: JSON.stringify(requestPayload),";
        readonly handleResponse: "        const result = await response.json();";
        readonly emitData: "{\n            result,\n            operation: response.status === 201 ? \"created\" : \"updated\"\n          }";
        readonly operationDescription: "create/update resource";
    };
    readonly DELETE: {
        readonly requestBody: "";
        readonly handleResponse: "        const result = response.status === 204 ? { deleted: true } : await response.json();";
        readonly emitData: "{\n            result,\n            operation: \"deleted\"\n          }";
        readonly operationDescription: "delete resource";
    };
    readonly PATCH: {
        readonly requestBody: "\n          body: JSON.stringify(requestPayload),";
        readonly handleResponse: "        const result = await response.json();";
        readonly emitData: "{\n            result,\n            operation: \"updated\"\n          }";
        readonly operationDescription: "update resource";
    };
};
//# sourceMappingURL=blockTemplate.d.ts.map