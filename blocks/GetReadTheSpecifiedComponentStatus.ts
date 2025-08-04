import { AppBlock, events } from "@slflows/sdk/v1";

export const GetReadTheSpecifiedComponentStatus: AppBlock = {
  name: "Read the specified ComponentStatus",
  description: `Read the specified ComponentStatus`,
  category: "ComponentStatus",

  inputs: {
    default: {
      config: {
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
        const { name } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/componentstatuses/${name}`;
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
      name: "Componentstatuses Details",
      description: `The retrieved Componentstatuses object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          conditions: { type: "array", items: { type: "string" } },
          kind: { type: "string" },
          metadata: { type: "string" }
        },
        required: []
      },
    },
  },
};