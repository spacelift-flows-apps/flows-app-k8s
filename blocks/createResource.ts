import { AppBlock, events } from "@slflows/sdk/v1";
import { makeK8sRequest, buildApiPath, buildAuthConfig } from "./utils";

import yaml from "js-yaml";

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
            "Resource body must include apiVersion, kind, and metadata.name",
          );
        }

        const namespace = resourceBody.metadata.namespace || "default";

        const apiPath = buildApiPath(
          resourceBody.apiVersion,
          resourceBody.kind,
          namespace,
        );

        const response = await makeK8sRequest({
          sslCert: sslCert,
          auth: auth,
          resourceBody: resourceBody,
          skipSSLVerification: !!input.app.config.skipSSLVerification,
          method: "POST",
          contentType: "application/json",
          apiPath: apiPath,
          apiServerUrl: apiServerUrl,
        });

        const createdResource = await response.json();

        await events.emit({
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
