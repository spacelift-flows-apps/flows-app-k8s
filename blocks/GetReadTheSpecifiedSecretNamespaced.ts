import { AppBlock, events } from "@slflows/sdk/v1";

export const GetReadTheSpecifiedSecretNamespaced: AppBlock = {
  name: "Read the specified Secret",
  description: `Read the specified Secret`,
  category: "Secret",

  inputs: {
    default: {
      config: {
        namespace: {
          name: "Namespace",
          description: `Namespace parameter`,
          type: {
            "type": "string"
          },
          required: true,
        },
        name: {
          name: "Name",
          description: `Name parameter`,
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
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          let errorDetails = '';
          try {
            const errorResponse = await response.text();
            errorDetails = errorResponse;
          } catch (e) {
            errorDetails = 'Unable to read error response';
          }
          throw new Error(`Failed to retrieve data: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit(result);
      },
    },
  },

  outputs: {
    default: {
      name: "Secrets Details",
      description: `The retrieved Secrets object`,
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