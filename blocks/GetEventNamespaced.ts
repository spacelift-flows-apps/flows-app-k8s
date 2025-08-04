import { AppBlock, events } from "@slflows/sdk/v1";

export const GetEventNamespaced: AppBlock = {
  name: "Get event (namespaced)",
  description: "read the specified Event",
  category: "core_v1",

  inputs: {
    default: {
      config: {
        namespace: {
          name: "Namespace",
          description: "Namespace parameter",
          type: {
            "type": "string"
          },
          required: true,
        },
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
        const { namespace, name } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/events/${name}`;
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
          action: { type: "string" },
          apiVersion: { type: "string" },
          count: { type: "number" },
          eventTime: { type: "string" },
          firstTimestamp: { type: "string" },
          involvedObject: { type: "string" },
          kind: { type: "string" },
          lastTimestamp: { type: "string" },
          message: { type: "string" },
          metadata: { type: "string" },
          reason: { type: "string" },
          related: { type: "string" },
          reportingComponent: { type: "string" },
          reportingInstance: { type: "string" },
          series: { type: "string" },
          source: { type: "string" },
          type: { type: "string" }
        },
        required: ["metadata", "involvedObject"]
      },
    },
  },
};