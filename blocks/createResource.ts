import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest } from "./utils";

export const createResource: AppBlock = {
  name: "Create Resource",
  description: "Create any resource with a complete resource body",
  category: "Kubernetes",

  inputs: {
    default: {
      config: {
        resourceBody: {
          name: "Resource Body",
          description:
            "Complete Kubernetes resource definition (JSON object with apiVersion, kind, metadata, spec)",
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
          !resourceBody.metadata?.name
        ) {
          throw new Error(
            "Resource body must include apiVersion, kind, and metadata.name",
          );
        }

        const namespace = resourceBody.metadata.namespace || "default";

        const response = await makeK8sRequest({
          sslCert: sslCert,
          token: token,
          resourceBody: resourceBody,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "POST",
          contentType: "application/json",
          apiVersion: resourceBody.apiVersion,
          kind: resourceBody.kind,
          namespace: namespace,
          name: resourceBody.metadata.name,
          apiServerUrl: apiServerUrl,
        });

        const createdResource = await response.json();

        await events.emit({
          success: true,
          resource: createdResource,
          name: createdResource.metadata?.name,
          namespace: createdResource.metadata?.namespace,
          kind: createdResource.kind,
          apiVersion: createdResource.apiVersion,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Created Resource",
      description: "The created Kubernetes resource with metadata",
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
