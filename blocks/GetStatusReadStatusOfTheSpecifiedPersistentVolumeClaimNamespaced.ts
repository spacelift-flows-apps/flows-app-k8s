import { AppBlock, events } from "@slflows/sdk/v1";

export const GetStatusReadStatusOfTheSpecifiedPersistentVolumeClaimNamespaced: AppBlock = {
  name: "Read status of the specified PersistentVolumeClaim",
  description: `Read status of the specified PersistentVolumeClaim`,
  category: "PersistentVolumeClaim",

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

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/persistentvolumeclaims/${name}/status`;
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
      name: "Persistentvolumeclaims Details",
      description: `The retrieved Persistentvolumeclaims object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          kind: { type: "string" },
          metadata: { type: "string" },
          spec: { type: "string" },
          status: { type: "string" }
        },
        required: []
      },
    },
  },
};