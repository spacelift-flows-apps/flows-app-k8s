# Kubernetes Flows App

A Flows app that provides comprehensive integration with Kubernetes APIs, allowing you to manage cluster resources directly from your flows.

## Features

This app provides blocks for:

### Resource Management

- **Create Resource** - Create new Kubernetes resources from YAML or JSON manifests
- **Get Resource** - Retrieve specific resource details by name and namespace
- **List Resources** - Query and list resources with filters and selectors
- **Update Resource** - Replace entire resource configurations
- **Patch Resource** - Apply partial updates to existing resources
- **Delete Resource** - Remove individual resources
- **Bulk Delete Resources** - Remove multiple resources matching criteria
- **Resource Block** - Unified block for any Kubernetes resource operation

## Quick Start

1. **Install the app** in your Flows workspace
2. **Configure authentication**:
   - **Token-based**: Provide a Kubernetes API token (service account token or user token)
   - **Certificate-based**: Provide both client certificate and client key
   - **AWS EKS**: Provide AWS credentials JSON for EKS cluster authentication
3. **Configure API access**:
   - API Server URL (defaults to in-cluster service: `https://kubernetes.default.svc`)
   - Optional SSL cluster certificate
   - SSL verification settings
4. **Add blocks to your flows** and configure resource operations

## Configuration

### Authentication Methods

Choose **one** of the following authentication methods:

#### Token Authentication
- **Token**: Kubernetes API authentication token
  - Service account tokens
  - User authentication tokens
  - OIDC tokens

#### Certificate Authentication
- **Client Certificate**: X.509 client certificate for authentication
- **Client Key**: Private key corresponding to the client certificate

#### AWS EKS Authentication (Recommended for EKS clusters)
- **AWS Credentials**: JSON string containing AWS credentials for EKS authentication
  - **Required fields**: `accessKeyId`, `secretAccessKey`, `region`, `clusterId`
  - **Optional fields**: `sessionToken` (for temporary credentials)
  - **Example format**:
    ```json
    {
      "accessKeyId": "AKIAIOSFODNN7EXAMPLE",
      "secretAccessKey": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      "region": "us-west-2",
      "clusterId": "my-eks-cluster",
      "sessionToken": "optional-session-token"
    }
    ```

**Note**: You can only use one authentication method at a time. For security, consider using the STS app to manage AWS credentials and reference them in this field.

### Connection Settings

- **API Server URL**: Kubernetes API server endpoint (default: `https://kubernetes.default.svc`)
- **SSL Cluster Certificate**: Optional cluster CA certificate for TLS verification
- **Skip SSL Verification**: Bypass SSL certificate validation (not recommended for production)

## Block Categories

### Resources

All Kubernetes resource operations including CRUD operations, bulk operations, and unified resource management.

## Usage Examples

### Creating a Deployment

Use the **Create Resource** block with a deployment manifest:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  namespace: default
spec:
  replicas: 3
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
      - name: my-app
        image: nginx:latest
        ports:
        - containerPort: 80
```

### Listing Pods with Labels

Use the **List Resources** block with label selectors:

- **API Version**: `v1`
- **Kind**: `Pod`
- **Namespace**: `default`
- **Label Selector**: `app=my-app`

### Patching a Resource

Use the **Patch Resource** block for strategic merge patches:

```json
{
  "spec": {
    "replicas": 5
  }
}
```

## Authentication Setup

### Service Account Token (In-Cluster)

For in-cluster usage, the app can use the default service account:

1. Ensure your service account has appropriate RBAC permissions
2. Use default API server URL: `https://kubernetes.default.svc`
3. Token authentication will use the mounted service account token

### External Cluster Access

For external cluster access:

1. **Get cluster info**: `kubectl cluster-info`
2. **Create service account**: `kubectl create serviceaccount flows-app`
3. **Create cluster role binding**: `kubectl create clusterrolebinding flows-app --clusterrole=cluster-admin --serviceaccount=default:flows-app`
4. **Get token**: `kubectl create token flows-app`

### Certificate-Based Authentication

For certificate authentication:

1. Generate client certificates using your cluster's CA
2. Configure the client certificate and key in the app settings
3. Ensure the certificate has appropriate permissions


## Supported Resource Types

This app supports all Kubernetes resources including:

- **Core resources**: Pods, Services, ConfigMaps, Secrets, PersistentVolumes, etc.
- **Apps resources**: Deployments, StatefulSets, DaemonSets, ReplicaSets
- **Networking**: Ingresses, NetworkPolicies  
- **RBAC**: Roles, RoleBindings, ClusterRoles, ClusterRoleBindings
- **Custom Resources**: Any CRDs installed in your cluster

## Support

For issues or feature requests related to Kubernetes integration:

- [Kubernetes API Documentation](https://kubernetes.io/docs/reference/kubernetes-api/)
- [kubectl Reference](https://kubernetes.io/docs/reference/kubectl/)
- [RBAC Authorization](https://kubernetes.io/docs/reference/access-authn-authz/rbac/)
