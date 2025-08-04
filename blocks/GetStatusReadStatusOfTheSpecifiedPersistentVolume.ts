import { AppBlock, events } from "@slflows/sdk/v1";

export const GetStatusReadStatusOfTheSpecifiedPersistentVolume: AppBlock = {
  name: "Read status of the specified PersistentVolume",
  description: `Read status of the specified PersistentVolume`,
  category: "PersistentVolume",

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

        const baseUrl = `${apiServerUrl}/api/v1/persistentvolumes/${name}/status`;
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
      name: "Persistentvolumes Details",
      description: `The retrieved Persistentvolumes object`,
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