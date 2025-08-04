import { AppBlock, events } from "@slflows/sdk/v1";

export const WatchListEvent: AppBlock = {
  name: "Watch list event",
  description: "watch individual changes to a list of Event. deprecated: use the 'watch' parameter with a list operation instead.",
  category: "core_v1",

  inputs: {
    default: {
      config: {

      },
      onEvent: async (input) => {

        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/watch/events`;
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
      name: "core_v1 List",
      description: "List of core_v1 objects",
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