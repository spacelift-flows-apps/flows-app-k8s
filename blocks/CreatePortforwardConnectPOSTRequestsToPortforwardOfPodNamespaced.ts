import { AppBlock, events } from "@slflows/sdk/v1";

export const CreatePortforwardConnectPOSTRequestsToPortforwardOfPodNamespaced: AppBlock = {
  name: "Connect POST requests to portforward of Pod",
  description: `Connect POST requests to portforward of Pod`,
  category: "Pod",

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

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/pods/${name}/portforward`;
        const url = baseUrl;
        const requestPayload: any = {};
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          let errorDetails = '';
          try {
            const errorResponse = await response.text();
            errorDetails = errorResponse;
          } catch (e) {
            errorDetails = 'Unable to read error response';
          }
          throw new Error(`Failed to create resource: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: "created"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Created Pods",
      description: `The created Pods object`,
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