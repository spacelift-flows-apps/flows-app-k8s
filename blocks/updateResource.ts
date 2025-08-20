import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

import yaml from "js-yaml";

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
            "Complete Kubernetes resource definition to replace the existing resource (JSON object OR YAML string)",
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
      onEvent: async (input) => {
        const sslCert = input.app.config.sslCert as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;
        const auth = await buildAuthConfig(input.app.config);

        let resourceBody = input.event.inputConfig.resourceBody;

        if (typeof input.event.inputConfig.resourceBody === "string") {
          resourceBody = yaml.load(input.event.inputConfig.resourceBody);
        }

        if (
          !resourceBody.apiVersion ||
          !resourceBody.kind ||
          !resourceBody.metadata?.name
        ) {
          throw new Error(
            "Resource body must include apiVersion, kind, metadata.name, metadata.namespace",
          );
        }

        const namespace = resourceBody.metadata.namespace || "default";

        const apiPath = buildApiPath(
          resourceBody.apiVersion,
          resourceBody.kind,
          namespace,
          resourceBody.metadata.name,
        );

        const response = await makeK8sRequest({
          sslCert: sslCert,
          auth: auth,
          resourceBody: resourceBody,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "PUT",
          contentType: "application/json",
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
        });

        const updatedResource = await response.json();

        await events.emit({
          resource: updatedResource,
          name: updatedResource.metadata?.name,
          namespace: namespace,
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
