import { AppBlock, events } from "@slflows/sdk/v1";

export const UpdatePartiallyUpdateTheSpecifiedEventNamespaced: AppBlock = {
  name: "Partially update the specified Event",
  description: `Partially update the specified Event`,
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
        dryRun: {
          name: "Dry Run",
          description: `Dry Run parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        fieldManager: {
          name: "Field Manager",
          description: `Field Manager parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        fieldValidation: {
          name: "Field Validation",
          description: `Field Validation parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        force: {
          name: "Force",
          description: `Force parameter`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation, force } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/events/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        if (force !== undefined) queryParams.append('force', String(force));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        const requestPayload: any = {};
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "PATCH",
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
          throw new Error(`Failed to update resource: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: "updated"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Updated Events",
      description: `The updated Events object`,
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