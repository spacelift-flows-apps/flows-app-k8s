import { defineApp } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";
import { makeK8sRequest, AuthConfig } from "./blocks/utils.ts";

export const app = defineApp({
  name: "Kubernetes API",
  installationInstructions:
    "General Kubernetes API integration for creating and listing resources.\n\nTo install:\n1. Add your Kubernetes API token\n2. Configure the Kubernetes API server URL\n3. Start using the blocks in your flows",

  blocks,

  config: {
    token: {
      name: "Kubernetes Token",
      description: "Kubernetes API authentication token",
      type: "string",
      required: false,
      sensitive: true,
    },
    clientCertificate: {
      name: "Client Certificate",
      description: "Client Certificate",
      type: "string",
      required: false,
      sensitive: true,
    },
    clientKey: {
      name: "Client Key",
      description: "Client Key",
      type: "string",
      required: false,
      sensitive: true,
    },
    apiServerUrl: {
      name: "API Server URL",
      description: "Kubernetes API server URL",
      type: "string",
      required: true,
      default: "https://kubernetes.default.svc",
    },
    sslCert: {
      name: "SSL cluster cert",
      type: "string",
      required: false,
    },
    skipSSLVerification: {
      name: "Skip SSL Verification",
      type: "boolean",
      required: false,
      default: false,
    },
  },
  async onSync(input) {
    const config = input.app.config;

    // Validate authentication configuration
    const hasToken =
      config.token &&
      typeof config.token === "string" &&
      config.token.trim() !== "";
    const hasClientCert =
      config.clientCertificate &&
      typeof config.clientCertificate === "string" &&
      config.clientCertificate.trim() !== "";
    const hasClientKey =
      config.clientKey &&
      typeof config.clientKey === "string" &&
      config.clientKey.trim() !== "";
    const hasBothClientAuth = hasClientCert && hasClientKey;

    if (!hasToken && !hasBothClientAuth) {
      const errorMessage =
        "Authentication required: either provide a token or both clientCertificate and clientKey";
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: errorMessage,
      };
    }

    if (hasToken && hasBothClientAuth) {
      const errorMessage =
        "Only one authentication method allowed: either token or clientCertificate/clientKey, not both";
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: errorMessage,
      };
    }

    if (hasClientCert && !hasClientKey) {
      const errorMessage =
        "clientKey is required when clientCertificate is provided";
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: errorMessage,
      };
    }

    if (hasClientKey && !hasClientCert) {
      const errorMessage =
        "clientCertificate is required when clientKey is provided";
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: errorMessage,
      };
    }

    // Test connection with a basic API request
    const auth: AuthConfig = hasToken
      ? { token: config.token as string }
      : {
          clientCert: config.clientCertificate as string,
          clientKey: config.clientKey as string,
        };

    try {
      await makeK8sRequest({
        sslCert: config.sslCert as string,
        auth: auth,
        resourceBody: null,
        skipSSLVerification: !!config.skipSSLVerification,
        method: "GET",
        apiPath: "/api",
        apiServerUrl: config.apiServerUrl as string,
      });
    } catch (error: any) {
      const errorMessage = `Failed to connect to Kubernetes API: ${error.message}`;
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: "Failed to connect to Kubernetes API",
      };
    }

    return {
      newStatus: "ready" as const,
    };
  },
});
