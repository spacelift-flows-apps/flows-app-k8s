const path = '/api/v1/namespaces/{namespace}/persistentvolumeclaims/{name}/status';
const segments = path.split('/');
console.log('Path:', path);
console.log('Segments:', segments);

// Extract subresource logic
for (let i = 0; i < segments.length - 1; i++) {
  const segment = segments[i];
  if ((segment === '{name}' || segment === '{id}') && i + 1 < segments.length) {
    const nextSegment = segments[i + 1];
    if (nextSegment && !nextSegment.startsWith('{')) {
      console.log('Found subresource:', nextSegment);
    }
  }
}

// Extract resource name logic
const namespacedIndex = segments.indexOf('namespaces');
console.log('Namespaced index:', namespacedIndex);
if (namespacedIndex >= 0 && namespacedIndex + 2 < segments.length) {
  const resourceSegment = segments[namespacedIndex + 2];
  console.log('Resource segment:', resourceSegment);
}