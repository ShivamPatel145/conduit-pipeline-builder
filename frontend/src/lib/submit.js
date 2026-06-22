// Turns the live graph into a request, calls the backend, and shapes the result
// for the validation modal. Kept out of React so the network logic is testable.
// If the backend is unreachable we fall back to the local analysis and flag the
// result as offline rather than dead-ending the user.

import { parsePipeline, ApiError } from './api';
import { analyzePipeline } from './validate';
import { cleanNode, cleanEdge } from './persistence';

// Minimal payload for the backend. Reuses cleanNode/cleanEdge from persistence so
// the submitted graph and a saved file always have the same shape.
export function serializePipeline(nodes, edges) {
  return {
    nodes: nodes.map(cleanNode),
    edges: edges.map(cleanEdge),
  };
}

// Submit for analysis. Always resolves with a result object the modal can render;
// never throws.
export async function submitPipeline(nodes, edges, opts = {}) {
  const payload = serializePipeline(nodes, edges);
  // The local analysis gives the richer check list and doubles as the fallback.
  const local = analyzePipeline(nodes, edges);

  try {
    const remote = await parsePipeline(payload, opts);
    // Backend wins for the three official numbers; keep our extra UI details.
    return {
      ...local,
      num_nodes: remote.num_nodes,
      num_edges: remote.num_edges,
      is_dag: remote.is_dag,
      ok: local.ok && remote.is_dag,
      offline: false,
      error: null,
    };
  } catch (err) {
    const message =
      err instanceof ApiError ? err.message : 'Unexpected error while analyzing the pipeline.';
    return { ...local, offline: true, error: message };
  }
}
