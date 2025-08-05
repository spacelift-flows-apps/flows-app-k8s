import { AppBlock, events } from "@slflows/sdk/v1";
import { buildApiPath, buildApiUrl } from "./utils";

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

        const {
          apiVersion,
          kind,
          name,
          namespace,
          patchBody,
          patchType = "strategic",
        } = input.event.inputConfig;
        const token = input.app.config.token as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const apiPath = buildApiPath(apiVersion, kind, namespace, name);
        const url = buildApiUrl(apiServerUrl, apiPath);

        const contentTypeMap = {
          strategic: "application/strategic-merge-patch+json",
          merge: "application/merge-patch+json",
          json: "application/json-patch+json",
        };

        let response;
        try {
          response = await fetch(url, {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type":
                contentTypeMap[patchType as keyof typeof contentTypeMap],
              Accept: "application/json",
            },
            body: JSON.stringify(patchBody),
            ...(dispatcher && { dispatcher }),
          });
        } catch (fetchError: any) {
          throw new Error(
            `Failed to connect to Kubernetes API server: ${fetchError.message}\n` +
              `URL: ${url}\n` +
              `Method: PATCH\n` +
              `SSL Cert provided: ${!!sslCert}\n` +
              `Skip SSL verification: ${!!input.app.config.skipSSLVerification}\n` +
              `Full error: ${fetchError.stack || fetchError.toString()}`,
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `Failed to patch resource: ${response.status} ${response.statusText}: ${errorText}\n` +
              `URL: ${url}\n` +
              `Method: PATCH\n` +
              `Headers: ${JSON.stringify(response.headers, null, 2)}`,
          );
        }

        const patchedResource = await response.json();

        await events.emit({
          success: true,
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
