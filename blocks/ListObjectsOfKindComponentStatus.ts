import { AppBlock, events } from "@slflows/sdk/v1";

export const ListObjectsOfKindComponentStatus: AppBlock = {
  name: "List objects of kind ComponentStatus",
  description: `List objects of kind ComponentStatus`,
  category: "ComponentStatus",

  inputs: {
    default: {
      config: {

      },
      onEvent: async (input) => {

        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/componentstatuses`;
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
      name: "Componentstatuses List",
      description: `List of Componentstatuses objects`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          items: { type: "array", items: { type: "string" } },
          kind: { type: "string" },
          metadata: { type: "string" }
        },
        required: ["items"]
      },
    },
  },
};