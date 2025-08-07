import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

export const bulkDeleteResources: AppBlock = {
  name: "Bulk Delete Resources",
  description:
    "Delete a single resource by name or multiple resources with optional filtering",
  category: "Kubernetes",

  inputs: {
    default: {
      config: {
        apiVersion: {
          name: "API Version",
          description:
            "Kubernetes API version (e.g., 'v1', 'apps/v1', 'extensions/v1beta1')",
          type: "string",
          required: true,
        },
        kind: {
          name: "Resource Kind",
          description:
            "Kubernetes resource kind (e.g., 'Pod', 'Service', 'Deployment')",
          type: "string",
          required: true,
        },
        name: {
          name: "Resource Name",
          description:
            "Name of the specific resource to delete (leave empty for bulk deletion)",
          type: "string",
          required: false,
        },
        namespace: {
          name: "Namespace",
          description:
            "Namespace of the resource(s) (leave empty for cluster-scoped resources)",
          type: "string",
          required: false,
        },
        labelSelector: {
          name: "Label Selector",
          description:
            "Label selector for filtering resources to delete (e.g., 'app=nginx,version=v1') - only used for bulk deletion",
          type: "string",
          required: false,
        },
        fieldSelector: {
          name: "Field Selector",
          description:
            "Field selector for filtering resources to delete (e.g., 'status.phase=Failed') - only used for bulk deletion",
          type: "string",
          required: false,
        },
        gracePeriodSeconds: {
          name: "Grace Period Seconds",
          description:
            "Grace period in seconds for graceful deletion (optional)",
          type: "number",
          required: false,
        },
        propagationPolicy: {
          name: "Propagation Policy",
          description:
            "How to handle deletion of dependent objects (Foreground, Background, or Orphan)",
          type: "string",
          required: false,
        },
      },
      onEvent: async (input) => {
        const sslCert = input.app.config.sslCert as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;
        const auth = buildAuthConfig(input.app.config);

        const {
          apiVersion,
          kind,
          name,
          namespace,
          labelSelector,
          fieldSelector,
          gracePeriodSeconds,
          propagationPolicy,
        } = input.event.inputConfig;

        // Add query parameters for bulk deletion (when name is not specified)
        const queryParams = new URLSearchParams();
        if (!name) {
          if (labelSelector) queryParams.append("labelSelector", labelSelector);
          if (fieldSelector) queryParams.append("fieldSelector", fieldSelector);
        }

        // Prepare delete options
        const deleteOptions: any = {};
        if (gracePeriodSeconds !== undefined) {
          deleteOptions.gracePeriodSeconds = gracePeriodSeconds;
        }
        if (propagationPolicy) {
          deleteOptions.propagationPolicy = propagationPolicy;
        }

        let body: object | undefined;
        let contentType: string | undefined;
        if (Object.keys(deleteOptions).length > 0) {
          contentType = "application/json";
          body = deleteOptions;
        }

        const apiPath = buildApiPath(
          apiVersion,
          kind,
          namespace,
          name
        );

        const response = await makeK8sRequest({
          sslCert: sslCert,
          auth: auth,
          resourceBody: body,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "DELETE",
          contentType: contentType,
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
          urlSearchParams: queryParams,
        });

        const deleteResult = await response.json();

        // Handle different response types
        let deletedItems: any[] = [];
        let deletedCount = 0;
        let operationType = "";

        if (name) {
          // Single resource deletion
          deletedItems = [deleteResult];
          deletedCount = 1;
          operationType = "single";
        } else {
          // Bulk deletion - response is typically a Status object
          if (
            deleteResult.kind === "Status" &&
            deleteResult.status === "Success"
          ) {
            // For bulk deletions, we get a Status response
            // We need to determine how many were deleted from the details
            if (deleteResult.details && deleteResult.details.name) {
              deletedItems = [
                {
                  name: deleteResult.details.name,
                  kind: deleteResult.details.kind,
                },
              ];
              deletedCount = 1;
            } else {
              // For collection deletions, the count might be in the message or we set it to unknown
              deletedCount = 0; // We don't know the exact count from the response
            }
            operationType = "bulk";
          } else if (deleteResult.items) {
            // Some APIs might return a list of deleted items
            deletedItems = deleteResult.items;
            deletedCount = deleteResult.items.length;
            operationType = "bulk";
          } else {
            // Fallback
            deletedItems = [deleteResult];
            deletedCount = 1;
            operationType = "bulk";
          }
        }

        await events.emit({
          result: deleteResult,
          deletedItems: deletedItems,
          deletedCount: deletedCount,
          operationType: operationType,
          name: name,
          namespace: namespace,
          kind: kind,
          apiVersion: apiVersion,
          labelSelector: labelSelector,
          fieldSelector: fieldSelector,
          status: deleteResult.status || "Deleted",
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Bulk Delete Result",
      description: "Result of the bulk delete operation with metadata",
      default: true,
      type: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          result: { type: "object" },
          deletedItems: {
            type: "array",
            items: { type: "object" },
          },
          deletedCount: { type: "number" },
          operationType: { type: "string" },
          name: { type: "string" },
          namespace: { type: "string" },
          kind: { type: "string" },
          apiVersion: { type: "string" },
          labelSelector: { type: "string" },
          fieldSelector: { type: "string" },
          status: { type: "string" },
        },
        required: [
          "success",
          "result",
          "deletedItems",
          "deletedCount",
          "operationType",
          "kind",
          "apiVersion",
          "status",
        ],
      },
    },
  },
};
