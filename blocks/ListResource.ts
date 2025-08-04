import { AppBlock, events } from "@slflows/sdk/v1";

export const ListResource: AppBlock = {
  name: "List resource",
  description: "get available resources",
  category: "core_v1",

  inputs: {
    default: {
      config: {

      },
      onEvent: async (input) => {

        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/`;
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
      name: "core_v1 List",
      description: "List of core_v1 objects",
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