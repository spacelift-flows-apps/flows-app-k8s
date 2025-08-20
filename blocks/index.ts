/**
 * Block Registry for {{APP_NAME}}
 *
 * This file exports all blocks as a dictionary for easy registration.
 *
 * Usage in main.ts:
 *   import { blocks } from "./blocks/index.ts";
 *   export const app: App = {
 *     blocks: Object.values(blocks)
 *   };
 *
 * Adding new blocks:
 * 1. Create your block file (e.g., myBlock.ts)
 * 2. Import and add it to the blocks dictionary below
 * 3. Export it for type safety and external use
 */

import { createResource } from "./createResource";
import { listResources } from "./listResources";
import { updateResource } from "./updateResource";
import { patchResource } from "./patchResource";
import { deleteResource } from "./deleteResource";
import { getResource } from "./getResource";
import { bulkDeleteResources } from "./bulkDeleteResources";
import { resourceBlock } from "./resource";
import { awsCredentials } from "./awsCredentials";

/**
 * Dictionary of all available blocks
 * Key: block identifier (for programmatic access)
 * Value: block definition
 */
export const blocks = {
  createResource: createResource,
  listResources: listResources,
  updateResource: updateResource,
  patchResource: patchResource,
  deleteResource: deleteResource,
  getResource: getResource,
  bulkDeleteResources: bulkDeleteResources,
  resource: resourceBlock,
  awsCredentials: awsCredentials,
} as const;

// Named exports for individual blocks (optional, for external imports)
export {
  createResource,
  listResources,
  updateResource,
  patchResource,
  deleteResource,
  getResource,
  bulkDeleteResources,
  resourceBlock,
  awsCredentials,
};
