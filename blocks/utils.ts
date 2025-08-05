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
