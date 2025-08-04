import { AppBlock, events } from "@slflows/sdk/v1";

export const WatchGetPersistentvolume: AppBlock = {
  name: "Watch get persistentvolume",
  description: "watch changes to an object of kind PersistentVolume. deprecated: use the 'watch' parameter with a list operation instead, filtered to a single item with the 'fieldSelector' parameter.",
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
      },
      onEvent: async (input) => {
        const { name } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/watch/persistentvolumes/${name}`;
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
          object: { type: "string" },
          type: { type: "string" }
        },
        required: ["type", "object"]
      },
    },
  },
};