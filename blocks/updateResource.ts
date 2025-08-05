import { AppBlock, events } from "@slflows/sdk/v1";
import { buildApiPath, buildApiUrl } from "./utils";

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
        let dispatcher;

        if (sslCert) {
          const { Agent } = await import("undici");
          dispatcher = new Agent({
            connect: {
              ca: sslCert,
            },
          });
        } else if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";
        }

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

        const apiPath = buildApiPath(
          resourceBody.apiVersion,
          resourceBody.kind,
          resourceBody.metadata.namespace,
          resourceBody.metadata.name,
        );
        const url = buildApiUrl(apiServerUrl, apiPath);

        let response;
        try {
          response = await fetch(url, {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(resourceBody),
            ...(dispatcher && { dispatcher }),
          });
        } catch (fetchError: any) {
          throw new Error(
            `Failed to connect to Kubernetes API server: ${fetchError.message}\n` +
              `URL: ${url}\n` +
              `Method: PUT\n` +
              `SSL Cert provided: ${!!sslCert}\n` +
              `Skip SSL verification: ${!!input.app.config.skipSSLVerification}\n` +
              `Full error: ${fetchError.stack || fetchError.toString()}`,
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `Failed to update resource: ${response.status} ${response.statusText}: ${errorText}\n` +
              `URL: ${url}\n` +
              `Method: PUT\n` +
              `Headers: ${JSON.stringify(response.headers, null, 2)}`,
          );
        }

        const updatedResource = await response.json();

        await events.emit({
          success: true,
          resource: updatedResource,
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
