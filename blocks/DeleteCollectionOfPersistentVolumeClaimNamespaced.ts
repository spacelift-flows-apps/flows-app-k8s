import { AppBlock, events } from "@slflows/sdk/v1";

export const DeleteCollectionOfPersistentVolumeClaimNamespaced: AppBlock = {
  name: "Delete collection of PersistentVolumeClaim",
  description: `Delete collection of PersistentVolumeClaim`,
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
        continue: {
          name: "Continue",
          description: `Continue parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        dryRun: {
          name: "Dry Run",
          description: `Dry Run parameter`,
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
        gracePeriodSeconds: {
          name: "Grace Period Seconds",
          description: `Grace Period Seconds parameter`,
          type: {
            "type": "number"
          },
          required: false,
        },
        ignoreStoreReadErrorWithClusterBreakingPotential: {
          name: "Ignore Store Read Error With Cluster Breaking Potential",
          description: `Ignore Store Read Error With Cluster Breaking Potential parameter`,
          type: {
            "type": "boolean"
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
        orphanDependents: {
          name: "Orphan Dependents",
          description: `Orphan Dependents parameter`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
        propagationPolicy: {
          name: "Propagation Policy",
          description: `Propagation Policy parameter`,
          type: {
            "type": "string"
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
      },
      onEvent: async (input) => {
        const { namespace, continue: continueParam, dryRun, fieldSelector, gracePeriodSeconds, ignoreStoreReadErrorWithClusterBreakingPotential, labelSelector, limit, orphanDependents, propagationPolicy, resourceVersion, resourceVersionMatch, sendInitialEvents, timeoutSeconds } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/persistentvolumeclaims`;
        const queryParams = new URLSearchParams();
        if (continueParam !== undefined) queryParams.append('continue', String(continueParam));
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldSelector !== undefined) queryParams.append('fieldSelector', String(fieldSelector));
        if (gracePeriodSeconds !== undefined) queryParams.append('gracePeriodSeconds', String(gracePeriodSeconds));
        if (ignoreStoreReadErrorWithClusterBreakingPotential !== undefined) queryParams.append('ignoreStoreReadErrorWithClusterBreakingPotential', String(ignoreStoreReadErrorWithClusterBreakingPotential));
        if (labelSelector !== undefined) queryParams.append('labelSelector', String(labelSelector));
        if (limit !== undefined) queryParams.append('limit', String(limit));
        if (orphanDependents !== undefined) queryParams.append('orphanDependents', String(orphanDependents));
        if (propagationPolicy !== undefined) queryParams.append('propagationPolicy', String(propagationPolicy));
        if (resourceVersion !== undefined) queryParams.append('resourceVersion', String(resourceVersion));
        if (resourceVersionMatch !== undefined) queryParams.append('resourceVersionMatch', String(resourceVersionMatch));
        if (sendInitialEvents !== undefined) queryParams.append('sendInitialEvents', String(sendInitialEvents));
        if (timeoutSeconds !== undefined) queryParams.append('timeoutSeconds', String(timeoutSeconds));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "DELETE",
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
          throw new Error(`Failed to delete resource: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = response.status === 204 ? { deleted: true } : await response.json();
        
        await events.emit({
            result,
            operation: "deleted"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Delete Result",
      description: `Result of the delete operation`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          code: { type: "number" },
          details: { type: "string" },
          kind: { type: "string" },
          message: { type: "string" },
          metadata: { type: "string" },
          reason: { type: "string" },
          status: { type: "string" }
        },
        required: []
      },
    },
  },
};