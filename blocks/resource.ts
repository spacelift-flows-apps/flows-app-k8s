import {
  AppBlock,
  AppLifecycleStatus,
  EntityInput,
  EntityLifecycleCallbackOutput,
  kv,
} from "@slflows/sdk/v1";
import { makeK8sRequest, NotFoundError, buildApiPath, buildAuthConfig } from "./utils";
import { createHash } from "crypto";

import yaml from "js-yaml";

const resourceKey = `k8s-resource`;

// Helper function to determine resource status from Kubernetes response
function getResourceStatus(resource: any): AppLifecycleStatus {
  if (!resource) return "failed";

  // Different resource types have different status structures
  if (resource.status) {
    // For Deployments - use official Kubernetes completion criteria
    if (resource.kind === "Deployment") {
      const status = resource.status;

      // Check if deployment has zero replicas (scaled down - considered ready)
      if (status.replicas === 0) {
        return "ready";
      }

      // Check for complete deployment using Kubernetes official criteria:
      // 1. All replicas have been updated to the latest version
      // 2. All replicas are available
      // 3. No old replicas are running
      // 4. Progressing condition with NewReplicaSetAvailable reason
      const allReplicasUpdated = status.updatedReplicas === status.replicas;
      const allReplicasAvailable = status.availableReplicas === status.replicas;
      const noOldReplicas =
        !status.unavailableReplicas || status.unavailableReplicas === 0;

      // Check for Progressing condition with NewReplicaSetAvailable
      const progressingCondition = status.conditions?.find(
        (condition: any) => condition.type === "Progressing",
      );
      const isProgressingComplete =
        progressingCondition?.status === "True" &&
        progressingCondition?.reason === "NewReplicaSetAvailable";

      // Deployment is ready when all criteria are met
      if (
        allReplicasUpdated &&
        allReplicasAvailable &&
        noOldReplicas &&
        isProgressingComplete
      ) {
        return "ready";
      }

      // Check for failed deployment conditions
      const replicaFailureCondition = status.conditions?.find(
        (condition: any) =>
          condition.type === "ReplicaFailure" && condition.status === "True",
      );
      const progressingFailed = progressingCondition?.status === "False";

      if (replicaFailureCondition || progressingFailed) {
        return "failed";
      }

      // Otherwise deployment is in progress
      return "in_progress";
    }

    // For Pods
    if (resource.kind === "Pod") {
      const phase = resource.status.phase;
      switch (phase) {
        case "Running":
          return "ready";
        case "Succeeded":
          return "ready";
        case "Failed":
          return "failed";
        case "Pending":
          return "in_progress";
        default:
          return "failed";
      }
    }

    // For StatefulSets
    if (resource.kind === "StatefulSet") {
      const status = resource.status;
      if (status.readyReplicas === status.replicas && status.replicas > 0) {
        return "ready";
      } else {
        return "in_progress";
      }
    }

    // For DaemonSets
    if (resource.kind === "DaemonSet") {
      const status = resource.status;
      if (status.numberReady === status.desiredNumberScheduled) {
        return "ready";
      } else {
        return "in_progress";
      }
    }
  }

  // If resource exists but status is unclear, assume it's ready
  return "ready";
}

export const resourceBlock: AppBlock = {
  name: "Resource",
  description: "Sync Kubernetes resource with state management via KV store",
  category: "Kubernetes",
  config: {
    resourceBody: {
      name: "Resource Body",
      description:
        "Complete Kubernetes resource definition (JSON object with apiVersion, kind, metadata, spec OR YAML string)",
      type: {
        anyOf: [
          {
            type: "object",
            properties: {
              apiVersion: { type: "string" },
              kind: { type: "string" },
              metadata: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  namespace: { type: "string" },
                },
                required: ["name"],
              },
              spec: { type: "object" },
            },
            required: ["apiVersion", "kind", "metadata"],
          },
          {
            type: "string",
          },
        ],
      },
      required: true,
    },
  },

  async onDrain(input: EntityInput): Promise<EntityLifecycleCallbackOutput> {
    const sslCert = input.app.config.sslCert as string;
    const apiServerUrl = input.app.config.apiServerUrl as string;
    const auth = buildAuthConfig(input.app.config);

    const kvValue = await kv.block.get(resourceKey);

    const resource = kvValue.value.resource;
    const namespace = resource.metadata.namespace || "default";
    try {
      const apiPath = buildApiPath(
        resource.apiVersion,
        resource.kind,
        namespace,
        resource.metadata.name
      );
      
      await makeK8sRequest({
        sslCert: sslCert,
        auth: auth,
        resourceBody: null,
        skipSSLVerification: !!input.app.config.skipSSLVerification,
        method: "DELETE",
        apiPath: apiPath,
        apiServerUrl: apiServerUrl,
      });
      return {
        newStatus: "drained",
      };
    } catch (error) {
      console.error(`Error deleting resource: `, error);
      return {
        newStatus: "failed",
      };
    }
  },

  async onSync(input: EntityInput): Promise<EntityLifecycleCallbackOutput> {
    const sslCert = input.app.config.sslCert as string;
    const apiServerUrl = input.app.config.apiServerUrl as string;
    const auth = buildAuthConfig(input.app.config);
    
    let resourceBody = input.block.config.resourceBody;

    // Parse YAML if resourceBody is a string
    if (typeof resourceBody === "string") {
      resourceBody = yaml.load(resourceBody);
    }

    if (
      !resourceBody.apiVersion ||
      !resourceBody.kind ||
      !resourceBody.metadata?.name
    ) {
      return {
        newStatus: "failed",
        customStatusDescription:
          "Resource body must include apiVersion, kind, and metadata.name",
      };
    }

    const namespace = resourceBody.metadata.namespace || "default";
    resourceBody.metadata["app.kubernetes.io/managed-by"] = "spaceflows";

    // Create a hash of the resource body to detect changes
    const resourceHash = createHash("sha256")
      .update(JSON.stringify(resourceBody))
      .digest("hex");

    async function createResource() {
      const apiPath = buildApiPath(
        resourceBody.apiVersion,
        resourceBody.kind,
        namespace
      );
      
      const createResponse = await makeK8sRequest({
        sslCert: sslCert,
        auth: auth,
        resourceBody: resourceBody,
        skipSSLVerification: !!input.app.config.skipSSLVerification,
        method: "POST",
        contentType: "application/json",
        apiPath: apiPath,
        apiServerUrl: apiServerUrl,
      });
      const finalResource = await createResponse.json();
      return {
        newStatus: getResourceStatus(finalResource),
      };
    }

    async function updateResource() {
      const apiPath = buildApiPath(
        resourceBody.apiVersion,
        resourceBody.kind,
        namespace,
        resourceBody.metadata.name
      );
      
      const updateResponse = await makeK8sRequest({
        sslCert: sslCert,
        auth: auth,
        resourceBody: resourceBody,
        skipSSLVerification: !!input.app.config.skipSSLVerification,
        method: "PUT",
        contentType: "application/json",
        apiPath: apiPath,
        apiServerUrl: apiServerUrl,
      });
      const finalResource = await updateResponse.json();
      return {
        newStatus: getResourceStatus(finalResource),
      };
    }

    async function getResource() {
      const apiPath = buildApiPath(
        resourceBody.apiVersion,
        resourceBody.kind,
        namespace,
        resourceBody.metadata.name
      );
      
      return await makeK8sRequest({
        sslCert: sslCert,
        auth: auth,
        resourceBody: null,
        skipSSLVerification: !!input.app.config.skipSSLVerification,
        method: "GET",
        apiPath: apiPath,
        apiServerUrl: apiServerUrl,
      });
    }

    // Try to get existing manifest from KV store
    const existingData = await kv.block.get(resourceKey);

    if (existingData.value === undefined) {
      // Manifest doesn't exist in KV - store it and create resource
      await kv.block.set({
        key: resourceKey,
        value: {
          manifest: resourceBody,
          hash: resourceHash,
          lastSync: new Date().toISOString(),
        },
      });
      return await createResource();
    }
    const storedData = existingData.value as any;

    if (storedData.hash !== resourceHash) {
      const identifierComparison = compareResourceIdentifiers(
        storedData.manifest,
        resourceBody,
      );

      if (!identifierComparison.equal) {
        const changeDetails = identifierComparison.differences
          .map(
            (diff) => `${diff.field}: "${diff.oldValue}" → "${diff.newValue}"`,
          )
          .join(", ");

        const errorMessage = `Resource identifiers cannot be changed. Changes detected: ${changeDetails}. Please create a new block for this resource, or undo the changes.`;

        console.error(errorMessage);
        return {
          newStatus: "failed",
          customStatusDescription: "Resource identifiers cannot be changed.",
        };
      }

      // Manifest changed - update KV and resource
      await kv.block.set({
        key: resourceKey,
        value: {
          manifest: resourceBody,
          hash: resourceHash,
          lastSync: new Date().toISOString(),
        },
      });
      try {
        await getResource();
        return await updateResource();
      } catch (error: any) {
        if (error instanceof NotFoundError) {
          try {
            console.log(`Resource not found, recreating: `, error);
            return await createResource();
          } catch (error: any) {
            console.error(`Error recreating resource: `, error);
            return {
              newStatus: "failed",
              customStatusDescription: "failed to recreate resource",
            };
          }
        } else {
          console.error(`Error updating resource: `, error);
          return {
            newStatus: "failed",
            customStatusDescription: "failed to update resource",
          };
        }
      }
    }

    try {
      const getResponse = await getResource();

      const finalResource = await getResponse.json();
      return {
        newStatus: getResourceStatus(finalResource),
      };
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        try {
          console.log(`Resource not found, recreating: `, error);
          return await createResource();
        } catch (error: any) {
          console.error(`Error creating resource: `, error);
          return {
            newStatus: "failed",
            customStatusDescription: "failed to create resource",
          };
        }
      } else {
        console.error(`Error getting resource: `, error);
        return {
          newStatus: "failed",
          customStatusDescription: "failed to get resource",
        };
      }
    }
  },
};

interface ResourceIdentifierComparison {
  equal: boolean;
  differences: {
    field: string;
    oldValue: string;
    newValue: string;
  }[];
}

function compareResourceIdentifiers(
  oldData: any,
  newData: any,
): ResourceIdentifierComparison {
  const differences = [];

  const oldNamespace = oldData.metadata?.namespace || "default";
  const newNamespace = newData.metadata?.namespace || "default";
  const oldName = oldData.metadata?.name;
  const newName = newData.metadata?.name;
  const oldKind = oldData.kind;
  const newKind = newData.kind;
  const oldApiVersion = oldData.apiVersion;
  const newApiVersion = newData.apiVersion;

  if (oldName !== newName) {
    differences.push({
      field: "metadata.name",
      oldValue: oldName || "undefined",
      newValue: newName || "undefined",
    });
  }

  if (oldNamespace !== newNamespace) {
    differences.push({
      field: "metadata.namespace",
      oldValue: oldNamespace,
      newValue: newNamespace,
    });
  }

  if (oldKind !== newKind) {
    differences.push({
      field: "kind",
      oldValue: oldKind || "undefined",
      newValue: newKind || "undefined",
    });
  }

  if (oldApiVersion !== newApiVersion) {
    differences.push({
      field: "apiVersion",
      oldValue: oldApiVersion || "undefined",
      newValue: newApiVersion || "undefined",
    });
  }

  return {
    equal: differences.length === 0,
    differences,
  };
}
