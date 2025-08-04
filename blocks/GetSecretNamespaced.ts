import { AppBlock, events } from "@slflows/sdk/v1";

export const GetSecretNamespaced: AppBlock = {
  name: "Get secret (namespaced)",
  description: "read the specified Secret",
  category: "core_v1",

  inputs: {
    default: {
      config: {
        namespace: {
          name: "Namespace",
          description: "Namespace parameter",
          type: {
            "type": "string"
          },
          required: true,
        },
        name: {
          name: "Name",
          description: "Name parameter",
          type: {
            "type": "string"
          },
          required: true,
        },
      },
      onEvent: async (input) => {
        const { namespace, name } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/secrets/${name}`;
        const url = baseUrl;
        
        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to retrieve data: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        await events.emit(result);
      },
    },
  },

  outputs: {
    default: {
      name: "core_v1 Details",
      description: "The retrieved core_v1 object",
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          data: { type: "object", additionalProperties: { type: "string" } },
          immutable: { type: "boolean" },
          kind: { type: "string" },
          metadata: { type: "string" },
          stringData: { type: "object", additionalProperties: { type: "string" } },
          type: { type: "string" }
        },
        required: []
      },
    },
  },
};