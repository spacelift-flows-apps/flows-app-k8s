import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateReplaceTheSpecifiedConfigMapNamespaced: AppBlock = {
  name: "Replace the specified ConfigMap",
  description: `Replace the specified ConfigMap`,
  category: "ConfigMap",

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
        name: {
          name: "Name",
          description: `Name parameter`,
          type: {
            "type": "string"
          },
          required: true,
        },
        dryRun: {
          name: "Dry Run",
          description: `Dry Run parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        fieldManager: {
          name: "Field Manager",
          description: `Field Manager parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        fieldValidation: {
          name: "Field Validation",
          description: `Field Validation parameter`,
          type: {
            "type": "string"
          },
          required: false,
        },
        apiVersion: {
          name: "Api Version",
          description: `APIVersion defines the versioned schema of this representation of an object. Servers should convert recognized schemas to the latest internal value, and may reject unrecognized values. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources`,
          type: {
            "type": "string"
          },
          required: false,
        },
        binaryData: {
          name: "Binary Data",
          description: `BinaryData contains the binary data. Each key must consist of alphanumeric characters, '-', '_' or '.'. BinaryData can contain byte sequences that are not in the UTF-8 range. The keys stored in BinaryData must not overlap with the ones in the Data field, this is enforced during validation process. Using this field will require 1.10+ apiserver and kubelet.`,
          type: {
            "type": "object",
            "additionalProperties": {
              "type": "string"
            }
          },
          required: false,
        },
        data: {
          name: "Data",
          description: `Data contains the configuration data. Each key must consist of alphanumeric characters, '-', '_' or '.'. Values with non-UTF-8 byte sequences must use the BinaryData field. The keys stored in Data must not overlap with the keys in the BinaryData field, this is enforced during validation process.`,
          type: {
            "type": "object",
            "additionalProperties": {
              "type": "string"
            }
          },
          required: false,
        },
        immutable: {
          name: "Immutable",
          description: `Immutable, if set to true, ensures that data stored in the ConfigMap cannot be updated (only object metadata can be modified). If not set to true, the field can be modified at any time. Defaulted to nil.`,
          type: {
            "type": "boolean"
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
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation } = input.event.inputConfig;
        const { apiVersion, binaryData, data, immutable, kind, metadata } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/configmaps/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        const requestPayload: any = {};
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (binaryData !== undefined) requestPayload.binaryData = binaryData;
        if (data !== undefined) requestPayload.data = data;
        if (immutable !== undefined) requestPayload.immutable = immutable;
        if (kind !== undefined) requestPayload.kind = kind;
        if (metadata !== undefined) requestPayload.metadata = metadata;
        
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
      name: "Configmaps Result",
      description: `The created or updated Configmaps object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          binaryData: { type: "object", additionalProperties: { type: "string" } },
          data: { type: "object", additionalProperties: { type: "string" } },
          immutable: { type: "boolean" },
          kind: { type: "string" },
          metadata: { type: "string" }
        },
        required: []
      },
    },
  },
};