import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

export const patchResource: AppBlock = {
  name: "Patch Resource",
  description: "Apply partial updates to a resource using PATCH",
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
          description: "Name of the resource to patch",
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
        patchBody: {
          name: "Patch Body",
          description:
            "Partial resource definition containing only the fields to update",
          type: "string",
          required: true,
        },
        patchType: {
          name: "Patch Type",
          description: "Type of patch to apply (strategic, merge, or json)",
          type: "string",
          default: "strategic",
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
          patchBody,
          patchType = "strategic",
        } = input.event.inputConfig;

        const contentTypeMap = {
          strategic: "application/strategic-merge-patch+json",
          merge: "application/merge-patch+json",
          json: "application/json-patch+json",
        };

        const apiPath = buildApiPath(
          apiVersion,
          kind,
          namespace,
          name
        );

        const response = await makeK8sRequest({
          sslCert: sslCert,
          auth: auth,
          resourceBody: patchBody,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "PATCH",
          contentType: contentTypeMap[patchType as keyof typeof contentTypeMap],
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
        });

        const patchedResource = await response.json();

        await events.emit({
          resource: patchedResource,
          name: patchedResource.metadata?.name,
          namespace: patchedResource.metadata?.namespace,
          kind: patchedResource.kind,
          apiVersion: patchedResource.apiVersion,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Patched Resource",
      description: "The patched Kubernetes resource with metadata",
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
        },
        required: ["success", "resource", "name", "kind", "apiVersion"],
      },
    },
  },
};
