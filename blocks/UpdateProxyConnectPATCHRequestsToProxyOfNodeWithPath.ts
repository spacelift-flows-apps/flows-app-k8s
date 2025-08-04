import { AppBlock, events } from "@slflows/sdk/v1";

export const UpdateProxyConnectPATCHRequestsToProxyOfNodeWithPath: AppBlock = {
  name: "Connect PATCH requests to proxy of Node",
  description: `Connect PATCH requests to proxy of Node`,
  category: "Node",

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
        path: {
          name: "Path",
          description: `Path parameter`,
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
        const requestPayload: any = {};
        
        const response = await fetch(url, {
          method: "PATCH",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          throw new Error(`Failed to update resource: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: "updated"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Updated Nodes",
      description: `The updated Nodes object`,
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