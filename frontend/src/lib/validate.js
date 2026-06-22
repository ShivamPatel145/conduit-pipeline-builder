// Client-side pipeline analysis. The backend owns the official num_nodes /
// num_edges / is_dag, but we mirror the graph logic here for instant inline
// feedback (status dots, the validation summary) and as a fallback when the
// backend is unreachable. isDag uses Kahn's topological sort, which detects a
// cycle whenever some node never reaches in-degree 0.

import { getNodeDefinition } from '../nodes/registry';
import { qualifyHandle } from './handles';

// True if the directed graph has no cycles (Kahn's algorithm).
export function isDag(nodes, edges) {
  const indegree = new Map();
  const adjacency = new Map();
  nodes.forEach((n) => {
    indegree.set(n.id, 0);
    adjacency.set(n.id, []);
  });

  edges.forEach((e) => {
    if (!adjacency.has(e.source) || !indegree.has(e.target)) return; // ignore dangling edges
    adjacency.get(e.source).push(e.target);
    indegree.set(e.target, indegree.get(e.target) + 1);
  });

  const queue = [];
  indegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  let visited = 0;
  while (queue.length) {
    const id = queue.shift();
    visited += 1;
    (adjacency.get(id) || []).forEach((next) => {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    });
  }

  // Compare against the map size (unique ids), not nodes.length, so duplicate
  // ids don't report a phantom cycle. This matches the backend's set-based check.
  return visited === indegree.size;
}

/** True when the node has at least one incoming edge (optionally to a handle). */
export function hasIncoming(edges, nodeId, handleId) {
  return edges.some(
    (e) => e.target === nodeId && (!handleId || e.targetHandle === qualifyHandle(nodeId, handleId))
  );
}

/** True when the node has at least one outgoing edge. */
export function hasOutgoing(edges, nodeId) {
  return edges.some((e) => e.source === nodeId);
}

// Status that colors the node's dot and inspector pill, based on requiredInputs:
// 'running' while executing, 'error' if a required input is unwired, 'ready' if
// connected, otherwise 'idle' (valid but not yet wired in).
export function getNodeStatus(node, edges, running = false) {
  if (running) return 'running';
  const def = getNodeDefinition(node.type);
  const required = def?.requiredInputs || [];

  for (const handleId of required) {
    if (!hasIncoming(edges, node.id, handleId)) return 'error';
  }

  const connected = hasIncoming(edges, node.id) || hasOutgoing(edges, node.id);
  return connected ? 'ready' : 'idle';
}

/**
 * Full structural analysis used by the validation summary. Returns the official
 * counts plus a list of human-readable checks for the modal.
 */
export function analyzePipeline(nodes, edges) {
  const dag = isDag(nodes, edges);

  const inputs = nodes.filter((n) => getNodeDefinition(n.type)?.role === 'source').length;
  const outputs = nodes.filter((n) => getNodeDefinition(n.type)?.role === 'sink').length;

  const connectedIds = new Set();
  edges.forEach((e) => {
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  });
  const orphans = nodes.length > 1 ? nodes.filter((n) => !connectedIds.has(n.id)).length : 0;
  const dangling = nodes.filter((n) => getNodeStatus(n, edges) === 'error').length;

  const checks = [
    { ok: nodes.length > 0, text: nodes.length > 0 ? `${nodes.length} node${plural(nodes.length)} in pipeline` : 'Pipeline is empty' },
    { ok: dag, text: dag ? 'Acyclic graph — valid DAG' : 'Cycle detected — pipeline must be acyclic' },
    { ok: outputs > 0, text: outputs > 0 ? `${outputs} output destination${plural(outputs)}` : 'No output node connected' },
    { ok: dangling === 0, text: dangling === 0 ? 'All required inputs connected' : `${dangling} node${plural(dangling)} missing a required input` },
    { ok: orphans === 0, warn: orphans > 0, text: orphans === 0 ? 'No disconnected nodes' : `${orphans} disconnected node${plural(orphans)}` },
  ];

  const ok = nodes.length > 0 && dag && outputs > 0 && dangling === 0;

  return {
    ok,
    num_nodes: nodes.length,
    num_edges: edges.length,
    is_dag: dag,
    inputs,
    outputs,
    orphans,
    checks,
  };
}

function plural(n) {
  return n === 1 ? '' : 's';
}
