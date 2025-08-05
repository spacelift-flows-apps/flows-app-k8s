import { AppBlock, events } from "@slflows/sdk/v1";

export const updateResource: AppBlock = {
  name: "Update Kubernetes Resource (PUT)",
  description: "Replace a Kubernetes resource completely with new definition",
  category: "Kubernetes",

  inputs: {
    default: {
      config: {
        // apiVersion: {
        //   name: "API Version",
        //   description:
        //     "Kubernetes API version (e.g., 'v1', 'apps/v1', 'extensions/v1beta1')",
        //   type: "string",
        //   required: true,
        // },
        // kind: {
        //   name: "Resource Kind",
        //   description:
        //     "Kubernetes resource kind (e.g., 'Pod', 'Service', 'Deployment')",
        //   type: "string",
        //   required: true,
        // },
        // name: {
        //   name: "Resource Name",
        //   description: "Name of the resource to update",
        //   type: "string",
        //   required: true,
        // },
        // namespace: {
        //   name: "Namespace",
        //   description:
        //     "Namespace of the resource (leave empty for cluster-scoped resources)",
        //   type: "string",
        //   required: false,
        // },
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
        const url = `${apiServerUrl.replace(/\/$/, "")}${apiPath}`;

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

function buildApiPath(
  apiVersion: string,
  kind: string,
  namespace?: string,
  name?: string,
): string {
  const kindLower = kind.toLowerCase();
  const pluralKind = pluralize(kindLower);
  const resourcePath = name ? `/${name}` : "";

  if (apiVersion === "v1") {
    if (isNamespaced(kind)) {
      return `/api/v1/namespaces/${namespace}/${pluralKind}${resourcePath}`;
    } else {
      return `/api/v1/${pluralKind}${resourcePath}`;
    }
  } else {
    const [group, version] = apiVersion.includes("/")
      ? apiVersion.split("/")
      : ["", apiVersion];
    if (isNamespaced(kind)) {
      return `/apis/${group}/${version}/namespaces/${namespace}/${pluralKind}${resourcePath}`;
    } else {
      return `/apis/${group}/${version}/${pluralKind}${resourcePath}`;
    }
  }
}

function pluralize(word: string): string {
  const plurals: Record<string, string> = {
    pod: "pods",
    service: "services",
    deployment: "deployments",
    configmap: "configmaps",
    secret: "secrets",
    node: "nodes",
    namespace: "namespaces",
    persistentvolume: "persistentvolumes",
    persistentvolumeclaim: "persistentvolumeclaims",
    serviceaccount: "serviceaccounts",
    role: "roles",
    rolebinding: "rolebindings",
    clusterrole: "clusterroles",
    clusterrolebinding: "clusterrolebindings",
    ingress: "ingresses",
    networkpolicy: "networkpolicies",
    daemonset: "daemonsets",
    statefulset: "statefulsets",
    replicaset: "replicasets",
    job: "jobs",
    cronjob: "cronjobs",
  };

  return plurals[word] || `${word}s`;
}

function isNamespaced(kind: string): boolean {
  const namespacedResources = [
    "Pod",
    "Service",
    "Deployment",
    "ConfigMap",
    "Secret",
    "PersistentVolumeClaim",
    "ServiceAccount",
    "Role",
    "RoleBinding",
    "Ingress",
    "NetworkPolicy",
    "DaemonSet",
    "StatefulSet",
    "ReplicaSet",
    "Job",
    "CronJob",
  ];

  return namespacedResources.includes(kind);
}
