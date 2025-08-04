import { AppBlock, events } from "@slflows/sdk/v1";

export const ListOrWatchObjectsOfKindPersistentVolumeClaimNamespaced: AppBlock = {
  name: "List or watch objects of kind PersistentVolumeClaim",
  description: `List or watch objects of kind PersistentVolumeClaim`,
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
        allowWatchBookmarks: {
          name: "Allow Watch Bookmarks",
          description: `Allow Watch Bookmarks parameter`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
        continue: {
          name: "Continue",
          description: `Continue parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        fieldSelector: {
          name: "Field Selector",
          description: `Field Selector parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        labelSelector: {
          name: "Label Selector",
          description: `Label Selector parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        limit: {
          name: "Limit",
          description: `Limit parameter`,
          type: {
            "type": "number"
          },
          required: false,
        },
        resourceVersion: {
          name: "Resource Version",
          description: `Resource Version parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        resourceVersionMatch: {
          name: "Resource Version Match",
          description: `Resource Version Match parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        sendInitialEvents: {
          name: "Send Initial Events",
          description: `Send Initial Events parameter`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
        timeoutSeconds: {
          name: "Timeout Seconds",
          description: `Timeout Seconds parameter`,
          type: {
            "type": "number"
          },
          required: false,
        },
        watch: {
          name: "Watch",
          description: `Watch parameter`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, allowWatchBookmarks, continue: continueParam, fieldSelector, labelSelector, limit, resourceVersion, resourceVersionMatch, sendInitialEvents, timeoutSeconds, watch } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/persistentvolumeclaims`;
        const queryParams = new URLSearchParams();
        if (allowWatchBookmarks !== undefined) queryParams.append('allowWatchBookmarks', String(allowWatchBookmarks));
        if (continueParam !== undefined) queryParams.append('continue', String(continueParam));
        if (fieldSelector !== undefined) queryParams.append('fieldSelector', String(fieldSelector));
        if (labelSelector !== undefined) queryParams.append('labelSelector', String(labelSelector));
        if (limit !== undefined) queryParams.append('limit', String(limit));
        if (resourceVersion !== undefined) queryParams.append('resourceVersion', String(resourceVersion));
        if (resourceVersionMatch !== undefined) queryParams.append('resourceVersionMatch', String(resourceVersionMatch));
        if (sendInitialEvents !== undefined) queryParams.append('sendInitialEvents', String(sendInitialEvents));
        if (timeoutSeconds !== undefined) queryParams.append('timeoutSeconds', String(timeoutSeconds));
        if (watch !== undefined) queryParams.append('watch', String(watch));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        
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
      name: "Persistentvolumeclaims List",
      description: `List of Persistentvolumeclaims objects`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          items: { type: "array", items: { type: "string" } },
          kind: { type: "string" },
          metadata: { type: "string" }
        },
        required: ["items"]
      },
    },
  },
};