/**
 * Shared utilities for Kubernetes API blocks
 *
 * This file contains common functions used across all Kubernetes resource blocks
 * to avoid code duplication and ensure consistency.
 */

/**
 * Constructs a complete Kubernetes API URL by combining the API server URL with the resource path
 *
 * @param apiServerUrl - The Kubernetes API server URL (e.g., 'https://kubernetes.example.com' or 'https://k8s.local:6443/')
 * @param apiPath - The API path for the resource (e.g., '/api/v1/pods')
 * @returns The complete API URL with any trailing slash from the server URL removed
 *
 * @example
 * ```typescript
 * buildApiUrl("https://k8s.example.com/", "/api/v1/pods")
 * // Returns: "https://k8s.example.com/api/v1/pods"
 *
 * buildApiUrl("https://k8s.example.com", "/apis/apps/v1/deployments")
 * // Returns: "https://k8s.example.com/apis/apps/v1/deployments"
 * ```
 */
export function buildApiUrl(apiServerUrl: string, apiPath: string): string {
  return `${apiServerUrl.replace(/\/$/, "")}${apiPath}`;
}

/**
 * Creates an HTTP dispatcher for secure communication with Kubernetes API
 *
 * @param sslCert - PEM-formatted SSL certificate string for the Kubernetes API server
 * @param skipSSLVerification - Whether to skip SSL certificate verification
 * @returns Promise resolving to an undici Agent dispatcher, or undefined if no SSL configuration
 *
 * @example
 * ```typescript
 * // With SSL certificate
 * const dispatcher = await createHttpDispatcher(pemCert, false);
 *
 * // Skip SSL verification (for development)
 * const dispatcher = await createHttpDispatcher(null, true);
 *
 * // Use in fetch request
 * fetch(url, {
 *   method: "GET",
 *   ...(dispatcher && { dispatcher })
 * });
 * ```
 */
export async function createHttpDispatcher(
  sslCert: string | null | undefined,
  skipSSLVerification: boolean,
): Promise<any | undefined> {
  if (sslCert) {
    const { Agent } = await import("undici");
    return new Agent({
      connect: {
        ca: sslCert,
      },
    });
  } else if (skipSSLVerification) {
    process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";
  }

  return undefined;
}

/**
 * Builds the Kubernetes API path for a given resource
 *
 * @param apiVersion - Kubernetes API version (e.g., 'v1', 'apps/v1', 'extensions/v1beta1')
 * @param kind - Kubernetes resource kind (e.g., 'Pod', 'Service', 'Deployment')
 * @param namespace - Optional namespace for namespaced resources
 * @param name - Optional resource name for single resource operations
 * @returns The complete API path for the resource
 */
export function buildApiPath(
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

/**
 * Converts a Kubernetes resource kind to its plural form
 *
 * @param word - The singular form of the resource kind (lowercase)
 * @returns The plural form of the resource kind
 */
export function pluralize(word: string): string {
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

/**
 * Determines if a Kubernetes resource kind is namespaced
 *
 * @param kind - The Kubernetes resource kind (case-sensitive)
 * @returns true if the resource is namespaced, false if cluster-scoped
 */
export function isNamespaced(kind: string): boolean {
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

type K8sRequestParams = {
  sslCert?: string;
  token: string;
  resourceBody?: object | string | null;
  skipSSLVerification: boolean;
  method: string;
  contentType?: string;
  apiVersion: string;
  kind: string;
  namespace?: string;
  name?: string;
  apiServerUrl: string;
  urlSearchParams?: URLSearchParams;
};

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export async function makeK8sRequest(params: K8sRequestParams) {
  const dispatcher = await createHttpDispatcher(
    params.sslCert,
    params.skipSSLVerification,
  );

  const apiPath = buildApiPath(
    params.apiVersion,
    params.kind,
    params.namespace,
    params.name,
  );
  let url = buildApiUrl(params.apiServerUrl, apiPath);

  if (params.urlSearchParams && params.urlSearchParams.toString()) {
    url += `?${params.urlSearchParams.toString()}`;
  }

  let response;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${params.token}`,
    Accept: "application/json",
  };
  try {
    if (params.contentType) {
      headers["Content-Type"] = params.contentType;
    }

    const fetchOptions: any = {
      method: params.method,
      headers,
    };

    if (params.resourceBody !== null && params.resourceBody !== undefined) {
      fetchOptions.body =
        typeof params.resourceBody === "string"
          ? params.resourceBody
          : JSON.stringify(params.resourceBody);
    }

    if (dispatcher) {
      fetchOptions.dispatcher = dispatcher;
    }
    response = await fetch(url, fetchOptions);
  } catch (fetchError: any) {
    throw new Error(
      `Failed to connect to Kubernetes API server: ${fetchError.message}\n` +
        `URL: ${url}\n` +
        `Method: ${params.method}\n` +
        `SSL Cert provided: ${!!params.sslCert}\n` +
        `Skip SSL verification: ${params.skipSSLVerification}\n` +
        `Full error: ${fetchError.stack || fetchError.toString()}`,
    );
  }

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 404) {
      throw new NotFoundError(
        `Resource not found (404): ${errorText}\n` +
          `URL: ${url}\n` +
          `Method: ${params.method}\n`,
      );
    }

    throw new Error(
      `Kubernetes API request failed: ${response.status} ${response.statusText}: ${errorText}\n` +
        `URL: ${url}\n` +
        `Method: ${params.method}\n`,
    );
  }
  return response;
}
