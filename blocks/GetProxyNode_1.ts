import { AppBlock, events } from "@slflows/sdk/v1";

export const GetProxyNode_1: AppBlock = {
  name: "Proxy to node",
  description: "connect GET requests to proxy of Node",
  category: "core_v1",

  inputs: {
    default: {
      config: {
        name: {
          name: "Name",
          description: "Name parameter",
          type: {
            "type": "string"
          },
          required: true,
        },
        path: {
          name: "Path",
          description: "Path parameter",
          type: {
            "type": "string"
          },
          required: true,
        },
      },
      onEvent: async (input) => {
        const { name, path } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/nodes/${name}/proxy/${path}`;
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
          result: { type: "object" },
          operation: { type: "string" }
        },
        required: ["result"]
      },
    },
  },
};