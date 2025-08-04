import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateProxyConnectPUTRequestsToProxyOfNodeWithPath: AppBlock = {
  name: "Connect PUT requests to proxy of Node",
  description: `Connect PUT requests to proxy of Node`,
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
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "PUT",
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
          throw new Error(`Failed to proxy request: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.text();
        
        await events.emit({
            result,
            operation: "proxy_request"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Nodes Result",
      description: `The created or updated Nodes object`,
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