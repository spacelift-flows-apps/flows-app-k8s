import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateReplaceTheSpecifiedServiceAccountNamespaced: AppBlock = {
  name: "Replace the specified ServiceAccount",
  description: `Replace the specified ServiceAccount`,
  category: "ServiceAccount",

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
        automountServiceAccountToken: {
          name: "Automount Service Account Token",
          description: `AutomountServiceAccountToken indicates whether pods running as this service account should have an API token automatically mounted. Can be overridden at the pod level.`,
          type: {
            "type": "boolean"
          },
          required: false,
        },
        imagePullSecrets: {
          name: "Image Pull Secrets",
          description: `ImagePullSecrets is a list of references to secrets in the same namespace to use for pulling any images in pods that reference this ServiceAccount. ImagePullSecrets are distinct from Secrets because Secrets can be mounted in the pod, but ImagePullSecrets are only accessed by the kubelet. More info: https://kubernetes.io/docs/concepts/containers/images/#specifying-imagepullsecrets-on-a-pod`,
          type: {
            "type": "array",
            "items": {
              "type": "string"
            }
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
        secrets: {
          name: "Secrets",
          description: `Secrets is a list of the secrets in the same namespace that pods running using this ServiceAccount are allowed to use. Pods are only limited to this list if this service account has a "kubernetes.io/enforce-mountable-secrets" annotation set to "true". The "kubernetes.io/enforce-mountable-secrets" annotation is deprecated since v1.32. Prefer separate namespaces to isolate access to mounted secrets. This field should not be used to find auto-generated service account token secrets for use outside of pods. Instead, tokens can be requested directly using the TokenRequest API, or service account token secrets can be manually created. More info: https://kubernetes.io/docs/concepts/configuration/secret`,
          type: {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation } = input.event.inputConfig;
        const { apiVersion, automountServiceAccountToken, imagePullSecrets, kind, metadata, secrets } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/serviceaccounts/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        const requestPayload: any = {};
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (automountServiceAccountToken !== undefined) requestPayload.automountServiceAccountToken = automountServiceAccountToken;
        if (imagePullSecrets !== undefined) requestPayload.imagePullSecrets = imagePullSecrets;
        if (kind !== undefined) requestPayload.kind = kind;
        if (metadata !== undefined) requestPayload.metadata = metadata;
        if (secrets !== undefined) requestPayload.secrets = secrets;
        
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
      name: "Serviceaccounts Result",
      description: `The created or updated Serviceaccounts object`,
      default: true,
      type: {
        type: "object",
        properties: {
          apiVersion: { type: "string" },
          automountServiceAccountToken: { type: "boolean" },
          imagePullSecrets: { type: "array", items: { type: "string" } },
          kind: { type: "string" },
          metadata: { type: "string" },
          secrets: { type: "array", items: { type: "string" } }
        },
        required: []
      },
    },
  },
};