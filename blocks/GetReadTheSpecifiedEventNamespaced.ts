import { AppBlock, events } from "@slflows/sdk/v1";

export const GetReadTheSpecifiedEventNamespaced: AppBlock = {
  name: "Read the specified Event",
  description: `Read the specified Event`,
  category: "Event",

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

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/events/${name}`;
        const url = baseUrl;
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "GET",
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
          throw new Error(`Failed to retrieve data: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit(result);
      },
    },
  },

  outputs: {
    default: {
      name: "Events Details",
      description: `The retrieved Events object`,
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