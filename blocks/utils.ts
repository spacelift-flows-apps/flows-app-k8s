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
 * @param clientAuth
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
  clientAuth: { clientCert: string; clientKey: string } | null | undefined,
): Promise<any | undefined> {
  const { Agent } = await import("undici");

  // Initialize the agent options object
  const agentOptions: Record<string, any> = {
    connect: {} as any,
  };

  // If sslCert is provided, add it to the connect object as a CA certificate
  if (sslCert) {
    agentOptions.connect.ca = sslCert;
  }

  // If clientAuth is provided, add clientCert and clientKey to the connect object
  if (clientAuth) {
    agentOptions.connect.cert = clientAuth.clientCert;
    agentOptions.connect.key = clientAuth.clientKey;
  }

  // If skipSSLVerification is true, disable SSL verification by setting the environment variable
  if (skipSSLVerification) {
    process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";
  }

  // Return a new Agent with the configured options
  return new Agent(agentOptions);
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
  auth: AuthConfig;
  resourceBody?: object | string | null;
  skipSSLVerification: boolean;
  method: string;
  contentType?: string;
  apiPath: string;
  apiServerUrl: string;
  urlSearchParams?: URLSearchParams;
};

export type AuthConfig =
  | { token: string }
  | { clientCert: string; clientKey: string };

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * Builds AuthConfig from app configuration
 * Determines which authentication method to use based on available credentials
 *
 * @param appConfig - The app configuration object
 * @returns AuthConfig object with either token or client certificate authentication
 */
export function buildAuthConfig(appConfig: any): AuthConfig {
  const token = appConfig.token as string;
  const clientCert = appConfig.clientCertificate as string;
  const clientKey = appConfig.clientKey as string;

  // Validate that we have at least one authentication method
  const hasToken = token && token.trim() !== "";
  const hasClientAuth =
    clientCert &&
    clientKey &&
    clientCert.trim() !== "" &&
    clientKey.trim() !== "";

  if (hasToken) {
    return { token };
  } else if (hasClientAuth) {
    return { clientCert, clientKey };
  } else {
    throw new Error(
      "No valid authentication method found. Either provide a token or both clientCertificate and clientKey.",
    );
  }
}

export async function makeK8sRequest(params: K8sRequestParams) {
  const clientAuth =
    "clientCert" in params.auth
      ? { clientCert: params.auth.clientCert, clientKey: params.auth.clientKey }
      : null;

  const dispatcher = await createHttpDispatcher(
    params.sslCert,
    params.skipSSLVerification,
    clientAuth,
  );

  let url = buildApiUrl(params.apiServerUrl, params.apiPath);

  if (params.urlSearchParams && params.urlSearchParams.toString()) {
    url += `?${params.urlSearchParams.toString()}`;
  }

  let response;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  // Add Authorization header only if using token auth
  if ("token" in params.auth) {
    headers.Authorization = `Bearer ${params.auth.token}`;
  }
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
