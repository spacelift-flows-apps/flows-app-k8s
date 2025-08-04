import { AppBlock, events } from "@slflows/sdk/v1";

export const DeleteAReplicationControllerNamespaced: AppBlock = {
  name: "Delete a ReplicationController",
  description: `Delete a ReplicationController`,
  category: "ReplicationController",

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
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, gracePeriodSeconds, ignoreStoreReadErrorWithClusterBreakingPotential, orphanDependents, propagationPolicy } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/replicationcontrollers/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (gracePeriodSeconds !== undefined) queryParams.append('gracePeriodSeconds', String(gracePeriodSeconds));
        if (ignoreStoreReadErrorWithClusterBreakingPotential !== undefined) queryParams.append('ignoreStoreReadErrorWithClusterBreakingPotential', String(ignoreStoreReadErrorWithClusterBreakingPotential));
        if (orphanDependents !== undefined) queryParams.append('orphanDependents', String(orphanDependents));
        if (propagationPolicy !== undefined) queryParams.append('propagationPolicy', String(propagationPolicy));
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