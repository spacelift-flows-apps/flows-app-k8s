import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest } from "./utils";

export const getResource: AppBlock = {
  name: "Get Resource",
  description: "Get a specific resource by name",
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
          description: "Name of the resource to get",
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
      },
      onEvent: async (input) => {
        const sslCert = input.app.config.sslCert as string;

        const { apiVersion, kind, name, namespace } = input.event.inputConfig;
        const token = input.app.config.token as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const response = await makeK8sRequest({
          sslCert: sslCert,
          token: token,
          resourceBody: null,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "GET",
          apiVersion: apiVersion,
          kind: kind,
          namespace: namespace,
          name: name,
          apiServerUrl: apiServerUrl,
        });

        const resource = await response.json();

        await events.emit({
          success: true,
          resource: resource,
          name: resource.metadata?.name,
          namespace: resource.metadata?.namespace,
          kind: resource.kind,
          apiVersion: resource.apiVersion,
          status: resource.status,
          creationTimestamp: resource.metadata?.creationTimestamp,
          uid: resource.metadata?.uid,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Resource",
      description: "The Kubernetes resource with metadata",
      default: true,
      type: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          resource: { type: "object" },
          name: { type: "string" },
          namespace: { type: "string" },
          kind: { type: "string" },
          apiVersion: { type: "string" },
          status: { type: "object" },
          creationTimestamp: { type: "string" },
          uid: { type: "string" },
        },
        required: ["success", "resource", "name", "kind", "apiVersion"],
      },
    },
  },
};
