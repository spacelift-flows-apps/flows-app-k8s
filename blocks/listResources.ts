import { AppBlock, events } from "@slflows/sdk/v1";

export const listResources: AppBlock = {
  name: "List Kubernetes Resources",
  description:
    "List Kubernetes resources of a specific type with optional filtering",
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
        namespace: {
          name: "Namespace",
          description:
            "Namespace to list resources from (leave empty for cluster-wide or non-namespaced resources)",
          type: "string",
          required: false,
        },
        labelSelector: {
          name: "Label Selector",
          description:
            "Label selector for filtering resources (e.g., 'app=nginx,version=v1')",
          type: "string",
          required: false,
        },
        fieldSelector: {
          name: "Field Selector",
          description:
            "Field selector for filtering resources (e.g., 'status.phase=Running')",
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

        const { apiVersion, kind, namespace, labelSelector, fieldSelector } =
          input.event.inputConfig;
        const token = input.app.config.token as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const apiPath = buildApiPath(apiVersion, kind, namespace);
        let url = `${apiServerUrl.replace(/\/$/, "")}${apiPath}`;

        const queryParams = new URLSearchParams();
        if (labelSelector) queryParams.append("labelSelector", labelSelector);
        if (fieldSelector) queryParams.append("fieldSelector", fieldSelector);

        if (queryParams.toString()) {
          url += `?${queryParams.toString()}`;
        }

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
            `Failed to list resources: ${response.status} ${response.statusText}: ${errorText}\n` +
              `URL: ${url}\n` +
              `Method: GET\n` +
              `Headers: ${JSON.stringify(response.headers, null, 2)}`,
          );
        }

        const listResult = await response.json();

        await events.emit({
          success: true,
          kind: listResult.kind,
          apiVersion: listResult.apiVersion,
          items: listResult.items || [],
          count: listResult.items?.length || 0,
          metadata: listResult.metadata || {},
        });
      },
    },
  },

  outputs: {
    default: {
      name: "Resource List",
      description: "List of Kubernetes resources with metadata",
      default: true,
      type: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          kind: { type: "string" },
          apiVersion: { type: "string" },
          items: {
            type: "array",
            items: { type: "object" },
          },
          count: { type: "number" },
          metadata: { type: "object" },
        },
        required: ["success", "items", "count"],
      },
    },
  },
};

function buildApiPath(
  apiVersion: string,
  kind: string,
  namespace?: string,
): string {
  const kindLower = kind.toLowerCase();
  const pluralKind = pluralize(kindLower);

  if (apiVersion === "v1") {
    if (namespace && isNamespaced(kind)) {
      return `/api/v1/namespaces/${namespace}/${pluralKind}`;
    } else if (isNamespaced(kind)) {
      return `/api/v1/${pluralKind}`;
    } else {
      return `/api/v1/${pluralKind}`;
    }
  } else {
    const [group, version] = apiVersion.includes("/")
      ? apiVersion.split("/")
      : ["", apiVersion];
    if (namespace && isNamespaced(kind)) {
      return `/apis/${group}/${version}/namespaces/${namespace}/${pluralKind}`;
    } else if (isNamespaced(kind)) {
      return `/apis/${group}/${version}/${pluralKind}`;
    } else {
      return `/apis/${group}/${version}/${pluralKind}`;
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
