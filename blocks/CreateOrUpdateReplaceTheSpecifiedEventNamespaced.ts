import { AppBlock, events } from "@slflows/sdk/v1";

export const CreateOrUpdateReplaceTheSpecifiedEventNamespaced: AppBlock = {
  name: "Replace the specified Event",
  description: `Replace the specified Event`,
  category: "Event",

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
        action: {
          name: "Action",
          description: `What action was taken/failed regarding to the Regarding object.`,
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
        count: {
          name: "Count",
          description: `The number of times this event has occurred.`,
          type: {
            "type": "number"
          },
          required: false,
        },
        eventTime: {
          name: "Event Time",
          description: `Time when this Event was first observed.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        firstTimestamp: {
          name: "First Timestamp",
          description: `The time at which the event was first recorded. (Time of server receipt is in TypeMeta.)`,
          type: {
            "type": "string"
          },
          required: false,
        },
        involvedObject: {
          name: "Involved Object",
          description: `The object that this event is about.`,
          type: {
            "type": "string"
          },
          required: true,
        },
        kind: {
          name: "Kind",
          description: `Kind is a string value representing the REST resource this object represents. Servers may infer this from the endpoint the client submits requests to. Cannot be updated. In CamelCase. More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds`,
          type: {
            "type": "string"
          },
          required: false,
        },
        lastTimestamp: {
          name: "Last Timestamp",
          description: `The time at which the most recent occurrence of this event was recorded.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        message: {
          name: "Message",
          description: `A human-readable description of the status of this operation.`,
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
          required: true,
        },
        reason: {
          name: "Reason",
          description: `This should be a short, machine understandable string that gives the reason for the transition into the object's current status.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        related: {
          name: "Related",
          description: `Optional secondary object for more complex actions.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        reportingComponent: {
          name: "Reporting Component",
          description: `Name of the controller that emitted this Event, e.g. \`kubernetes.io/kubelet\`.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        reportingInstance: {
          name: "Reporting Instance",
          description: `ID of the controller instance, e.g. \`kubelet-xyzf\`.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        series: {
          name: "Series",
          description: `Data about the Event series this event represents or nil if it's a singleton Event.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        source: {
          name: "Source",
          description: `The component reporting this event. Should be a short machine understandable string.`,
          type: {
            "type": "string"
          },
          required: false,
        },
        type: {
          name: "Type",
          description: `Type of this event (Normal, Warning), new types could be added in the future`,
          type: {
            "type": "string"
          },
          required: false,
        },
      },
      onEvent: async (input) => {
        const { namespace, name, dryRun, fieldManager, fieldValidation } = input.event.inputConfig;
        const { action, apiVersion, count, eventTime, firstTimestamp, involvedObject, kind, lastTimestamp, message, metadata, reason, related, reportingComponent, reportingInstance, series, source, type } = input.event.inputConfig;
        const apiToken = input.app.config.apiToken as string;
        const apiServerUrl = input.app.config.apiServerUrl as string;

        const baseUrl = `${apiServerUrl}/api/v1/namespaces/${namespace}/events/${name}`;
        const queryParams = new URLSearchParams();
        if (dryRun !== undefined) queryParams.append('dryRun', String(dryRun));
        if (fieldManager !== undefined) queryParams.append('fieldManager', String(fieldManager));
        if (fieldValidation !== undefined) queryParams.append('fieldValidation', String(fieldValidation));
        const queryString = queryParams.toString();
        const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
        const requestPayload: any = {};
        if (action !== undefined) requestPayload.action = action;
        if (apiVersion !== undefined) requestPayload.apiVersion = apiVersion;
        if (count !== undefined) requestPayload.count = count;
        if (eventTime !== undefined) requestPayload.eventTime = eventTime;
        if (firstTimestamp !== undefined) requestPayload.firstTimestamp = firstTimestamp;
        requestPayload.involvedObject = involvedObject;
        if (kind !== undefined) requestPayload.kind = kind;
        if (lastTimestamp !== undefined) requestPayload.lastTimestamp = lastTimestamp;
        if (message !== undefined) requestPayload.message = message;
        requestPayload.metadata = metadata;
        if (reason !== undefined) requestPayload.reason = reason;
        if (related !== undefined) requestPayload.related = related;
        if (reportingComponent !== undefined) requestPayload.reportingComponent = reportingComponent;
        if (reportingInstance !== undefined) requestPayload.reportingInstance = reportingInstance;
        if (series !== undefined) requestPayload.series = series;
        if (source !== undefined) requestPayload.source = source;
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
      name: "Events Result",
      description: `The created or updated Events object`,
      default: true,
      type: {
        type: "object",
        properties: {
          action: { type: "string" },
          apiVersion: { type: "string" },
          count: { type: "number" },
          eventTime: { type: "string" },
          firstTimestamp: { type: "string" },
          involvedObject: { type: "string" },
          kind: { type: "string" },
          lastTimestamp: { type: "string" },
          message: { type: "string" },
          metadata: { type: "string" },
          reason: { type: "string" },
          related: { type: "string" },
          reportingComponent: { type: "string" },
          reportingInstance: { type: "string" },
          series: { type: "string" },
          source: { type: "string" },
          type: { type: "string" }
        },
        required: ["metadata", "involvedObject"]
      },
    },
  },
};