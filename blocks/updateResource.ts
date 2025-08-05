import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest } from "./utils";

export const updateResource: AppBlock = {
  name: "Update Resource (PUT)",
  description: "Replace a resource completely with new definition",
  category: "Kubernetes",

  inputs: {
    default: {
      config: {
        resourceBody: {
          name: "Resource Body",
          description:
            "Complete Kubernetes resource definition to replace the existing resource",
          type: {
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
          required: true,
        },
      },
      onEvent: async (input) => {
        const sslCert = input.app.config.sslCert as string;

        const resourceBody = input.event.inputConfig.resourceBody;

        const token = input.app.config.token as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        if (
          !resourceBody.apiVersion ||
          !resourceBody.kind ||
          !resourceBody.metadata?.name ||
          !resourceBody.metadata?.namespace
        ) {
          throw new Error(
            "Resource body must include apiVersion, kind, metadata.name, metadata.namespace",
          );
        }

        const response = await makeK8sRequest({
          sslCert: sslCert,
          token: token,
          resourceBody: resourceBody,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "PUT",
          contentType: "application/json",
          apiVersion: resourceBody.apiVersion,
          kind: resourceBody.kind,
          namespace: resourceBody.metadata.namespace,
          name: resourceBody.metadata.name,
          apiServerUrl: apiServerUrl,
        });

        const updatedResource = await response.json();

        await events.emit({
          success: true,
          resource: updatedResource,
          name: updatedResource.metadata?.name,
          namespace: updatedResource.metadata?.namespace,
          kind: updatedResource.kind,
          apiVersion: updatedResource.apiVersion,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Updated Resource",
      description: "The updated Kubernetes resource with metadata",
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
