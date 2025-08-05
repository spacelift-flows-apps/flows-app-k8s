import { defineApp } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";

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
      required: true,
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
});
