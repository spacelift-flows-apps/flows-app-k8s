import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateProxyConnectPOSTRequestsToProxyOfServiceNamespacedWithPath: AppBlock = {
  name: "Connect POST requests to proxy of Service",
  description: `Connect POST requests to proxy of Service`,
  category: "Service",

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
        const { namespace, name, path } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/services/${name}/proxy/${path}`;
        const url = baseUrl;
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "POST",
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
      name: "Created Services",
      description: `The created Services object`,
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