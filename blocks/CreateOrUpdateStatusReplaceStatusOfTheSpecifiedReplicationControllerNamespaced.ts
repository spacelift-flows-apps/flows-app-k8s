import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateStatusReplaceStatusOfTheSpecifiedReplicationControllerNamespaced: AppBlock = {
  name: "Replace status of the specified ReplicationController",
  description: `Replace status of the specified ReplicationController`,
  category: "ReplicationController",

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
          description: `If the Labels of a ReplicationController are empty, they are defaulted to be the same as the Pod(s) that the replication controller manages. Standard object's metadata. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#metadata`,
          type: {
            "type": "string"
          },
          required: false,
        },
        spec: {
          name: "Spec",
          description: `Spec defines the specification of the desired behavior of the replication controller. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status`,
          type: {
            "type": "string"
          },
          required: false,
        },
        status: {
          name: "Status",
          description: `Status is the most recently observed status of the replication controller. This data may be out of date by some window of time. Populated by the system. Read-only. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#spec-and-status`,
          type: {
            "type": "string"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation } = input.event.inputConfig;
        const { apiVersion, kind, metadata, spec, status } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/replicationcontrollers/${name}/status`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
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
      name: "Replicationcontrollers Result",
      description: `The created or updated Replicationcontrollers object`,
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