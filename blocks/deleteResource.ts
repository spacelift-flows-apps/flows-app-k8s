import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

export const deleteResource: AppBlock = {
  name: "Delete Resource",
  description: "Delete a specific resource by name",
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
          description: "Name of the resource to delete",
          type: "string",
          required: true,
        },
        namespace: {
          name: "Namespace",
          description:
            "Namespace of the resource (leave empty for cluster-scoped resources)",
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
          gracePeriodSeconds,
          propagationPolicy,
        } = input.event.inputConfig;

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
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
          contentType: contentType,
        });

        const deleteResult = await response.json();

        await events.emit({
          result: deleteResult,
          name: name,
          namespace: namespace,
          kind: kind,
          apiVersion: apiVersion,
          status: deleteResult.status || "Deleted",
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Delete Result",
      description: "Result of the delete operation with metadata",
      default: true,
      type: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          result: { type: "object" },
          name: { type: "string" },
          namespace: { type: "string" },
          kind: { type: "string" },
          apiVersion: { type: "string" },
          status: { type: "string" },
        },
        required: ["success", "result", "name", "kind", "apiVersion", "status"],
      },
    },
  },
};
