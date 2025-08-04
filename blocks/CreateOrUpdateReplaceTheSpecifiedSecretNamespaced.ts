import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateReplaceTheSpecifiedSecretNamespaced: AppBlock = {
  name: "Replace the specified Secret",
  description: `Replace the specified Secret`,
  category: "Secret",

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
        data: {
          name: "Data",
          description: `Data contains the secret data. Each key must consist of alphanumeric characters, '-', '_' or '.'. The serialized form of the secret data is a base64 encoded string, representing the arbitrary (possibly non-string) data value here. Described in https://tools.ietf.org/html/rfc4648#section-4`,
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
          description: `Immutable, if set to true, ensures that data stored in the Secret cannot be updated (only object metadata can be modified). If not set to true, the field can be modified at any time. Defaulted to nil.`,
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
        stringData: {
          name: "String Data",
          description: `stringData allows specifying non-binary secret data in string form. It is provided as a write-only input field for convenience. All keys and values are merged into the data field on write, overwriting any existing values. The stringData field is never output when reading from the API.`,
          type: {
            "type": "object",
            "additionalProperties": {
              "type": "string"
            }
          },
          required: false,
        },
        type: {
          name: "Type",
          description: `Used to facilitate programmatic handling of secret data. More info: https://kubernetes.io/docs/concepts/configuration/secret/#secret-types`,
          type: {
            "type": "string"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation } = input.event.inputConfig;
        const { apiVersion, data, immutable, kind, metadata, stringData, type } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/secrets/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        const requestPayload: any = {};
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (data !== undefined) requestPayload.data = data;
        if (immutable !== undefined) requestPayload.immutable = immutable;
        if (kind !== undefined) requestPayload.kind = kind;
        if (metadata !== undefined) requestPayload.metadata = metadata;
        if (stringData !== undefined) requestPayload.stringData = stringData;
        if (type !== undefined) requestPayload.type = type;
        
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
      name: "Secrets Result",
      description: `The created or updated Secrets object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          data: { type: "object", additionalProperties: { type: "string" } },
          immutable: { type: "boolean" },
          kind: { type: "string" },
          metadata: { type: "string" },
          stringData: { type: "object", additionalProperties: { type: "string" } },
          type: { type: "string" }
        },
        required: []
      },
    },
  },
};