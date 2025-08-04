import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateProxyConnectPUTRequestsToProxyOfServiceNamespacedWithPath: AppBlock = {
  name: "Connect PUT requests to proxy of Service",
  description: `Connect PUT requests to proxy of Service`,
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
        const requestPayload: any = {};
        
        const response = await fetch(url, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          throw new Error(`Failed to create/update resource: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: response.status === 201 ? "created" : "updated"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Services Result",
      description: `The created or updated Services object`,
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