import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateFinalizeReplaceFinalizeOfTheSpecifiedNamespace: AppBlock = {
  name: "Replace finalize of the specified Namespace",
  description: `Replace finalize of the specified Namespace`,
  category: "Namespace",

  inputs: {
    default: {
      config: {
        name: {
          name: "Name",
          description: `Name parameter`,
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
        spec: {
          name: "Spec",
          description: `Spec defines the behavior of the Namespace. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status`,
          type: {
            "type": "string"
          },
          required: false,
        },
        status: {
          name: "Status",
          description: `Status describes the current status of a Namespace. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status`,
          type: {
            "type": "string"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { name } = input.event.inputConfig;
        const { apiVersion, kind, metadata, spec, status } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${name}/finalize`;
        const url = baseUrl;
        const requestPayload: any = {};
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (kind !== undefined) requestPayload.kind = kind;
        if (metadata !== undefined) requestPayload.metadata = metadata;
        if (spec !== undefined) requestPayload.spec = spec;
        if (status !== undefined) requestPayload.status = status;
        
        if (input.app.config.skipSSLVerification) {
          process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = 0;
        }
        const response = await fetch(url, {
          method: "PUT",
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
          throw new Error(`Failed to create/update resource: ${response.status} ${response.statusText}. Response: ${errorDetails}`);
        }

        const result = await response.json();
        
        await events.emit({
            result,
            operation: response.status === 201 ? "created" : "updated"
          });
      },
    },
  },

  outputs: {
    default: {
      name: "Namespaces Result",
      description: `The created or updated Namespaces object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          kind: { type: "string" },
          metadata: { type: "string" },
          spec: { type: "string" },
          status: { type: "string" }
        },
        required: []
      },
    },
  },
};