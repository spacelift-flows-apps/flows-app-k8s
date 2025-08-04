import { defineApp } from "@slflows/sdk/v1";
import { blocks } from "./blocks/index";

export const app = defineApp({
  name: "Kubernetes",
  installationInstructions:
    "Kubernetes API integration for Flows.\n\nTo install:\n1. Add your Kubernetes API token\n2. Configure your cluster API server URL\n3. Start managing ConfigMaps in your flows",

  blocks,

  config: {
    apiToken: {
      name: "API Token",
      description: "Kubernetes API token for authentication",
      type: "string",
      required: true,
      sensitive: true,
    },
    apiServerUrl: {
      name: "API Server URL",
      description: "Kubernetes API server URL (e.g., https://your-cluster.example.com)",
      type: "string",
      required: true,
    },
    skipSSLVerification: {
      name: "Skip SSL Verification",
      type: "boolean",
      required: false,
      default: false,
    },
  },
});
