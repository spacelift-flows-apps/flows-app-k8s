import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

export const listResources: AppBlock = {
  name: "List Resources",
  description: "List resources of a specific type with optional filtering",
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
        namespace: {
          name: "Namespace",
          description:
            "Namespace to list resources from (leave empty for cluster-wide or non-namespaced resources)",
          type: "string",
          required: false,
        },
        labelSelector: {
          name: "Label Selector",
          description:
            "Label selector for filtering resources (e.g., 'app=nginx,version=v1')",
          type: "string",
          required: false,
        },
        fieldSelector: {
          name: "Field Selector",
          description:
            "Field selector for filtering resources (e.g., 'status.phase=Running')",
          type: "string",
          required: false,
        },
      },
      onEvent: async (input) => {
        const sslCert = input.app.config.sslCert as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;
        const auth = buildAuthConfig(input.app.config);

        const { apiVersion, kind, namespace, labelSelector, fieldSelector } =
          input.event.inputConfig;

        const queryParams = new URLSearchParams();
        if (labelSelector) queryParams.append("labelSelector", labelSelector);
        if (fieldSelector) queryParams.append("fieldSelector", fieldSelector);

        const apiPath = buildApiPath(
          apiVersion,
          kind,
          namespace
        );

        const response = await makeK8sRequest({
          sslCert: sslCert,
          auth: auth,
          resourceBody: null,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "GET",
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
          urlSearchParams: queryParams,
        });

        const listResult = await response.json();

        await events.emit({
          kind: listResult.kind,
          apiVersion: listResult.apiVersion,
          items: listResult.items || [],
          count: listResult.items?.length || 0,
          metadata: listResult.metadata || {},
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Resource List",
      description: "List of Kubernetes resources with metadata",
      default: true,
      type: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          kind: { type: "string" },
          apiVersion: { type: "string" },
          items: {
            type: "array",
            items: { type: "object" },
          },
          count: { type: "number" },
          metadata: { type: "object" },
        },
        required: ["success", "items", "count"],
      },
    },
  },
};
