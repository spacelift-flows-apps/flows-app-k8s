import { AppBlock, events } from "@slflows/sdk/v1";

export const ListAvailableResources: AppBlock = {
  name: "Get available resources",
  description: `Get available resources`,
  category: "ApiResource",

  inputs: {
    default: {
      config: {

      },
      onEvent: async (input) => {

        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/`;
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
      name: "ApiResources List",
      description: `List of ApiResources objects`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          groupVersion: { type: "string" },
          kind: { type: "string" },
          resources: { type: "array", items: { type: "string" } }
        },
        required: ["groupVersion", "resources"]
      },
    },
  },
};