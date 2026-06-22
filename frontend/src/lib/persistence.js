// Pipeline persistence: localStorage autosave plus portable JSON import/export.
// A snapshot keeps only what the user authored (node id/position/config + edge
// wiring) and drops transient UI fields; styling is re-derived from the registry
// on load. Both restore and import go through normalizeGraph, so a stale or
// hand-edited file can't load a broken graph (unknown node types and edges to
// missing endpoints are dropped).

import { NODE_TYPES } from '../nodes/registry';

const STORAGE_KEY = 'conduit.pipeline.v1';
const FILE_VERSION = 1;
const KNOWN_TYPES = new Set(NODE_TYPES);

// Portable node fields. Exported so the submit payload shares the same shape.
export function cleanNode(n) {
  return {
    id: n.id,
    type: n.type,
    position: n.position ?? { x: 0, y: 0 },
    data: n.data ?? {},
  };
}

// Reduce a live edge to its wiring; styling is re-derived on load.
export function cleanEdge(e) {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? null,
    targetHandle: e.targetHandle ?? null,
  };
}

// Capture the current graph as a portable snapshot.
export function snapshot({ nodes = [], edges = [], workflowName = '' } = {}) {
  return {
    name: workflowName,
    nodes: nodes.map(cleanNode),
    edges: edges.map(cleanEdge),
  };
}

// Validate and normalize an arbitrary object into a safe-to-load graph. Throws if
// it isn't shaped like a pipeline; otherwise drops unknown node types, collapses
// duplicate ids and prunes dangling edges. `skipped` counts discarded nodes so
// the caller can warn instead of silently losing data.
export function normalizeGraph(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.nodes) || !Array.isArray(obj.edges)) {
    throw new Error('That doesn’t look like a Conduit pipeline file.');
  }

  // Known types only, with unique ids (a duplicate id breaks edge wiring, React
  // keys, and the backend's set-based analysis).
  const seenNodeIds = new Set();
  const nodes = [];
  for (const n of obj.nodes) {
    if (!n || typeof n.id !== 'string' || !KNOWN_TYPES.has(n.type) || seenNodeIds.has(n.id)) continue;
    seenNodeIds.add(n.id);
    nodes.push(cleanNode(n));
  }

  // Keep edges whose endpoints both survived, with a guaranteed-unique id so two
  // parallel edges can never collapse to a single React key (silent edge loss).
  const seenEdgeIds = new Set();
  const edges = [];
  for (const e of obj.edges) {
    if (!e || !seenNodeIds.has(e.source) || !seenNodeIds.has(e.target)) continue;
    let id = e.id || `${e.source}__${e.target}__${e.sourceHandle ?? ''}__${e.targetHandle ?? ''}`;
    while (seenEdgeIds.has(id)) id = `${id}__${seenEdgeIds.size}`;
    seenEdgeIds.add(id);
    edges.push(cleanEdge({ ...e, id }));
  }

  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : 'Imported pipeline',
    nodes,
    edges,
    skipped: obj.nodes.length - nodes.length,
  };
}

/** Serialize a snapshot to the on-disk file format (versioned, pretty-printed). */
export function toPipelineJson(snap) {
  return JSON.stringify({ conduit: FILE_VERSION, ...snap }, null, 2);
}

/** Parse pipeline JSON text into a normalized graph (throws on bad input). */
export function parsePipelineFile(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t valid JSON.');
  }
  return normalizeGraph(obj);
}

/** Persist a snapshot to localStorage. Never throws (quota/private mode safe). */
export function saveToStorage(snap) {
  try {
    window.localStorage.setItem(STORAGE_KEY, toPipelineJson(snap));
    return true;
  } catch {
    return false;
  }
}

/** Restore the last autosaved graph, or null if absent/unreadable. */
export function loadFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    const graph = normalizeGraph(obj);
    // Restoring an autosave is not an import: keep the saved name verbatim
    // (including blank, which the store renders as 'Untitled pipeline') rather
    // than relabeling it to normalizeGraph's import-only 'Imported pipeline'.
    graph.name = typeof obj.name === 'string' ? obj.name : '';
    return graph;
  } catch {
    return null;
  }
}

function slugify(name) {
  return (
    String(name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'pipeline'
  );
}

/** Trigger a browser download of the snapshot as `<name>.conduit.json`. */
export function downloadPipeline(snap) {
  const blob = new Blob([toPipelineJson(snap)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(snap.name)}.conduit.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Read a user-selected File and resolve a normalized graph (rejects on error). */
export function readPipelineFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(parsePipelineFile(String(reader.result)));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsText(file);
  });
}
