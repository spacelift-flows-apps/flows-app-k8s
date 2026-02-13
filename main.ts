import { defineApp, kv } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";
import {
  makeK8sRequest,
  AuthConfig,
  buildAuthConfig,
  generateAwsToken,
} from "./blocks/utils.ts";

export const app = defineApp({
  name: "Kubernetes API",
  installationInstructions:
    "General Kubernetes API integration for creating and listing resources.\n\nTo install:\n1. Configure authentication (choose one method):\n   - Token-based: Provide a Kubernetes API token (service account token or user token)\n   - Certificate-based: Provide both client certificate and client key\n   - AWS EKS: Provide AWS credentials JSON for EKS cluster authentication\n2. Configure API access:\n   - API Server URL (defaults to in-cluster service: https://kubernetes.default.svc)\n   - Optional SSL cluster certificate\n   - SSL verification settings\n3. Start using the blocks in your flows",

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
    awsCredentials: {
      name: "AWS Credentials",
      description:
        "AWS credentials for EKS authentication (JSON format), required fields(accessKeyId, secretAccessKey, region, clusterId), optional fields(sessionToken). We suggest using the STS app to store secrets and reference them in this field.",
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

    let awsCreds: any = null;
    let hasAwsAuth = false;

    if (config.awsCredentials) {
      try {
        awsCreds = JSON.parse(config.awsCredentials);
        hasAwsAuth =
          awsCreds &&
          typeof awsCreds === "object" &&
          awsCreds.accessKeyId &&
          awsCreds.secretAccessKey &&
          awsCreds.region &&
          awsCreds.clusterId &&
          typeof awsCreds.accessKeyId === "string" &&
          typeof awsCreds.secretAccessKey === "string" &&
          typeof awsCreds.region === "string" &&
          typeof awsCreds.clusterId === "string";
      } catch (error) {
        console.error("Invalid JSON in awsCredentials:", error);
        hasAwsAuth = false;
      }
    }

    const authMethods = [hasToken, hasBothClientAuth, hasAwsAuth].filter(
      Boolean,
    );

    if (authMethods.length === 0) {
      const errorMessage =
        "Authentication required: provide either a token, both clientCertificate and clientKey, or awsCredentials JSON string with accessKeyId, secretAccessKey, region, and clusterId";
      console.error(errorMessage);
      return {
        newStatus: "failed" as const,
        customStatusDescription: errorMessage,
      };
    }

    if (authMethods.length > 1) {
      const errorMessage =
        "Only one authentication method allowed: either token, clientCertificate/clientKey, or AWS credentials";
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

    // Generate AWS token if needed
    if (hasAwsAuth) {
      try {
        const awsToken = await generateAwsToken(
          awsCreds.accessKeyId,
          awsCreds.secretAccessKey,
          awsCreds.sessionToken,
          awsCreds.region,
          awsCreds.clusterId,
        );
        await kv.app.set({ key: "aws_token", value: awsToken });
      } catch (error: any) {
        const errorMessage = `Failed to generate AWS token: ${error.message}`;
        console.error(errorMessage);
        return {
          newStatus: "failed" as const,
          customStatusDescription: errorMessage,
        };
      }
    }

    // Test connection with a basic API request
    let auth: AuthConfig;
    try {
      auth = await buildAuthConfig(config);
    } catch (error: any) {
      console.error(error.message);
      return {
        newStatus: "failed" as const,
        customStatusDescription: error.message,
      };
    }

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
