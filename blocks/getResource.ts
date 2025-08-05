import { AppBlock, events } from "@slflows/sdk/v1";
import { buildApiPath, buildApiUrl } from "./utils";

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

        const { apiVersion, kind, name, namespace } = input.event.inputConfig;
        const token = input.app.config.token as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const apiPath = buildApiPath(apiVersion, kind, namespace, name);
        const url = buildApiUrl(apiServerUrl, apiPath);

        let response;
        try {
          response = await fetch(url, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
            ...(dispatcher && { dispatcher }),
          });
        } catch (fetchError: any) {
          throw new Error(
            `Failed to connect to Kubernetes API server: ${fetchError.message}\n` +
              `URL: ${url}\n` +
              `Method: GET\n` +
              `SSL Cert provided: ${!!sslCert}\n` +
              `Skip SSL verification: ${!!input.app.config.skipSSLVerification}\n` +
              `Full error: ${fetchError.stack || fetchError.toString()}`,
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `Failed to get resource: ${response.status} ${response.statusText}: ${errorText}\n` +
              `URL: ${url}\n` +
              `Method: GET\n` +
              `Headers: ${JSON.stringify(response.headers, null, 2)}`,
          );
        }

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
