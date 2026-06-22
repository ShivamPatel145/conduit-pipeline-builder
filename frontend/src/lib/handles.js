// ReactFlow stores a node's handle as `${nodeId}-${handleId}` on edges, and node
// ids contain dashes (e.g. `text-3`), so the qualify/strip convention lives here
// once instead of being hand-built across BaseNode, the store and validation.

// Qualify a node-local handle id into the form stored on an edge.
export function qualifyHandle(nodeId, handleId) {
  return `${nodeId}-${handleId}`;
}

// Inverse of qualifyHandle: recover the node-local handle id (or '' if absent).
export function stripNodeId(handle, nodeId) {
  const prefix = `${nodeId}-`;
  return handle && handle.startsWith(prefix) ? handle.slice(prefix.length) : handle || '';
}
