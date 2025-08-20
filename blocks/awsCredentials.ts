import { AppBlock, events } from "@slflows/sdk/v1";
import { Sha256 } from "@aws-crypto/sha256-js";
import { SignatureV4 } from "@aws-sdk/signature-v4";

export const awsCredentials: AppBlock = {
  name: "AWS Credentials Token",
  description: "Generate AWS EKS token from AWS credentials",
  category: "AWS",

  inputs: {
    default: {
      config: {
        awsAccessKeyId: {
          name: "AWS Access Key ID",
          description: "AWS Access Key ID for authentication",
          type: { type: "string" },
          required: true,
        },
        awsSecretAccessKey: {
          name: "AWS Secret Access Key",
          description: "AWS Secret Access Key for authentication",
          type: { type: "string" },
          required: true,
        },
        awsSessionToken: {
          name: "AWS Session Token",
          description: "AWS Session Token (optional, for temporary credentials)",
          type: { type: "string" },
          required: false,
        },
        region: {
          name: "AWS Region",
          description: "AWS region for the EKS cluster",
          type: { type: "string" },
          required: true,
        },
        clusterId: {
          name: "Cluster ID",
          description: "EKS cluster identifier",
          type: { type: "string" },
          required: true,
        },
      },
      onEvent: async (input) => {
        const awsAccessKeyId = input.event.inputConfig.awsAccessKeyId;
        const awsSecretAccessKey = input.event.inputConfig.awsSecretAccessKey;
        const awsSessionToken = input.event.inputConfig.awsSessionToken;
        const region = input.event.inputConfig.region;
        const clusterId = input.event.inputConfig.clusterId;

        const signer = new SignatureV4({
          credentials: {
            accessKeyId:awsAccessKeyId,
            secretAccessKey:awsSecretAccessKey,
            sessionToken:awsSessionToken,
          },
          region: region,
          service: "sts",
          sha256: Sha256,
        });

        const request = await signer.presign(
            {
              headers: {
                host: `sts.${region}.amazonaws.com`,
                "x-k8s-aws-id": clusterId,
              },
              hostname: `sts.${region}.amazonaws.com`,
              method: "GET",
              path: "/",
              protocol: "https:",
              query: {
                Action: "GetCallerIdentity",
                Version: "2011-06-15",
              },
            },
            { expiresIn: 0 }
        );

        const query = Object.keys(request?.query ?? {})
            .map(
                (q) =>
                    encodeURIComponent(q) +
                    "=" +
                    encodeURIComponent(request.query?.[q] as string)
            )
            .join("&");

        const url = `https://${request.hostname}${request.path}?${query}`;

        const token = "k8s-aws-v1." + Buffer.from(url).toString("base64url");

        await events.emit({
          token: token,
        });
      },
    },
  },

  outputs: {
    default: {
      name: "AWS Token",
      description: "Generated AWS EKS authentication token",
      default: true,
      type: {
        type: "object",
        properties: {
          token: { type: "string" },
          region: { type: "string" },
          clusterId: { type: "string" },
        },
        required: ["token", "region", "clusterId"],
      },
    },
  },
};