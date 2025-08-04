import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateABindingNamespaced: AppBlock = {
  name: "Create a Binding",
  description: `Create a Binding`,
  category: "Binding",

  inputs: {
    default: {
      config: {
        namespace: {
          name: "Namespace",
          description: `Namespace parameter`,
          type: {
            "type": "string"
          },
          required: true,
        },
        apiVersion: {
          name: "Api Version",
          description: `APIVersion defines the versioned schema of this representation of an object. Servers should convert recognized schemas to the latest internal value, and may reject unrecognized values. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources`,
          type: {
            "type": "string"
          },
          required: false,
        },
        kind: {
          name: "Kind",
          description: `Kind is a string value representing the REST resource this object represents. Servers may infer this from the endpoint the client submits requests to. Cannot be updated. In CamelCase. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds`,
          type: {
            "type": "string"
          },
          required: false,
        },
        metadata: {
          name: "Metadata",
          description: `Standard object's metadata. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#metadata`,
          type: {
            "type": "string"
          },
          required: false,
        },
        target: {
          name: "Target",
          description: `The target object that you want to bind to the standard object.`,
          type: {
            "type": "string"
          },
          required: true,
        },
      },
      onEvent: async (input) => {
        const { namespace } = input.event.inputConfig;
        const { apiVersion, kind, metadata, target } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/bindings`;
        const url = baseUrl;
        const requestPayload: any = {};
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (kind !== undefined) requestPayload.kind = kind;
        if (metadata !== undefined) requestPayload.metadata = metadata;
        requestPayload.target = target;
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          let errorDetails = '';
          try {
            const errorResponse = await response.text();
            errorDetails = errorResponse;
          } catch (e) {
            errorDetails = 'Unable to read error response';
          }
          throw new Error(`Failed to create resource: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: "created"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Created Bindings",
      description: `The created Bindings object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          kind: { type: "string" },
          metadata: { type: "string" },
          target: { type: "string" }
        },
        required: ["target"]
      },
    },
  },
};