// Zustand store for the pipeline graph: nodes, edges, node-id allocation, field
// updates, selection and the "running" flag. Components subscribe to narrow
// slices so editing one node's field doesn't re-render the whole canvas.
//
// The only place the store touches the registry is seeding a new node's `data`
// from its type defaults; everything else about a node lives in the registry.

import { createWithEqualityFn } from 'zustand/traditional';
import {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'reactflow';
import { getNodeDefinition, getNodeAccent, getNodeHandles } from '../nodes/registry';
import { qualifyHandle } from '../lib/handles';

// The handle ids a node currently exposes, in the `${nodeId}-${id}` form
// ReactFlow stores on edges. Goes through getNodeHandles so dynamic Text-node
// variable handles are included.
function handleIdSet(node) {
  const { targets, sources } = getNodeHandles(node.type, node.data);
  const ids = new Set();
  [...targets, ...sources].forEach((h) => ids.add(qualifyHandle(node.id, h.id)));
  return ids;
}

// Recover per-type id counters from a set of nodes (ids look like `text-3`), so
// that after loading a saved/imported graph the next `getNodeID` won't collide
// with an existing id. Non-matching ids contribute nothing.
function countersFromNodes(nodes) {
  const counters = {};
  for (const n of nodes) {
    const m = /-(\d+)$/.exec(n.id || '');
    const k = m ? Number(m[1]) : 0;
    if (k > (counters[n.type] || 0)) counters[n.type] = k;
  }
  return counters;
}

// Color the edge by its source node's accent. Done here (not in the component)
// so drag-created and programmatic edges look identical.
function styledEdge(edge, sourceType) {
  const color = getNodeAccent(sourceType);
  return {
    ...edge,
    type: 'pipeline',
    animated: true,
    data: { ...(edge.data || {}), color },
    style: { stroke: color, strokeWidth: 2 },
    markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
  };
}

export const useStore = createWithEqualityFn((set, get) => ({
  nodes: [],
  edges: [],
  // Per-type monotonic counters → stable, human-readable ids (e.g. "text-3").
  nodeCounters: {},
  selectedNodeId: null,
  running: false,
  workflowName: 'Untitled pipeline',
  // Bumped every time the whole graph is replaced (load/import) so the canvas
  // can re-frame the newly loaded nodes. Plain edits never touch it.
  loadSeq: 0,

  setWorkflowName: (workflowName) => set({ workflowName }),

  // Per-type counters give stable, readable ids like "text-3".
  getNodeID: (type) => {
    const counters = { ...get().nodeCounters };
    counters[type] = (counters[type] || 0) + 1;
    set({ nodeCounters: counters });
    return `${type}-${counters[type]}`;
  },

  addNode: (type, position) => {
    const def = getNodeDefinition(type);
    if (!def) return null;
    const id = get().getNodeID(type);
    const node = {
      id,
      type,
      position,
      // Clone defaults so nodes never share a data reference.
      data: { ...(def.defaults || {}) },
      selected: true,
    };
    set((state) => ({
      // Deselect everything else, select the new node.
      nodes: [...state.nodes.map((n) => ({ ...n, selected: false })), node],
      selectedNodeId: id,
    }));
    return id;
  },

  // Replace the whole graph from a saved/imported snapshot. Edge styling is
  // re-derived here (it isn't persisted), id counters are recovered so new
  // nodes won't collide, and selection is cleared. `name` is applied if given.
  loadGraph: ({ nodes = [], edges = [], name } = {}) => {
    set((state) => {
      const loadedNodes = nodes.map((n) => ({ ...n, selected: false }));
      const byId = new Map(loadedNodes.map((n) => [n.id, n]));
      const styledEdges = edges.map((e) => styledEdge(e, byId.get(e.source)?.type));
      return {
        nodes: loadedNodes,
        edges: styledEdges,
        nodeCounters: countersFromNodes(loadedNodes),
        selectedNodeId: null,
        loadSeq: state.loadSeq + 1,
        ...(name !== undefined ? { workflowName: name } : {}),
      };
    });
  },

  // Reset to a blank pipeline.
  clearGraph: () =>
    set({
      nodes: [],
      edges: [],
      nodeCounters: {},
      selectedNodeId: null,
      workflowName: 'Untitled pipeline',
    }),

  onNodesChange: (changes) => {
    set((state) => {
      const nodes = applyNodeChanges(changes, state.nodes);
      // Keep selectedNodeId in sync with selection changes / removals. A single
      // click can emit several select changes at once (deselect the old node +
      // select the new one), so a newly-selected node always wins; only fall
      // back to clearing when the current selection was explicitly deselected.
      let selectedNodeId = state.selectedNodeId;
      const selectChanges = changes.filter((c) => c.type === 'select');
      const selected = selectChanges.find((c) => c.selected);
      if (selected) {
        selectedNodeId = selected.id;
      } else if (selectChanges.some((c) => c.id === selectedNodeId)) {
        selectedNodeId = null;
      }
      const removed = changes.some((c) => c.type === 'remove' && c.id === selectedNodeId);
      if (removed) selectedNodeId = null;
      return { nodes, selectedNodeId };
    });
  },

  onEdgesChange: (changes) => {
    set((state) => ({ edges: applyEdgeChanges(changes, state.edges) }));
  },

  // Called by ReactFlow during a drag; returning false shows the no-drop cursor.
  // We only reject clearly-invalid wiring: self-loops, exact duplicate edges, and
  // a second connection into an already-occupied input handle. A source handle
  // can still fan out to many targets.
  isValidConnection: (connection) => {
    const { source, target, sourceHandle, targetHandle } = connection;
    if (!source || !target) return false;
    if (source === target) return false; // self-loop

    const { edges } = get();
    for (const e of edges) {
      // Exact duplicate.
      if (
        e.source === source &&
        e.target === target &&
        e.sourceHandle === sourceHandle &&
        e.targetHandle === targetHandle
      ) {
        return false;
      }
      // Target handle already occupied (single-input).
      if (e.target === target && e.targetHandle === targetHandle) {
        return false;
      }
    }
    return true;
  },

  onConnect: (connection) => {
    set((state) => {
      // Re-check here too, in case an edge is added programmatically.
      if (!get().isValidConnection(connection)) return {};
      const sourceNode = state.nodes.find((n) => n.id === connection.source);
      const edge = styledEdge(connection, sourceNode?.type);
      return { edges: addEdge(edge, state.edges) };
    });
  },

  updateNodeField: (nodeId, field, value) => {
    set((state) => {
      const nodes = state.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, [field]: value } } : n
      );

      // For nodes whose handles come from data (Text's {{ variable }} ports),
      // editing that data can drop a handle an edge was wired to. Remove any
      // now-dangling edges so we don't show floating edges or overcount on submit.
      const changed = nodes.find((n) => n.id === nodeId);
      const def = changed && getNodeDefinition(changed.type);
      if (!def || typeof def.deriveHandles !== 'function') {
        return { nodes };
      }

      const valid = handleIdSet(changed);
      const edges = state.edges.filter((e) => {
        if (e.source === nodeId && e.sourceHandle && !valid.has(e.sourceHandle)) return false;
        if (e.target === nodeId && e.targetHandle && !valid.has(e.targetHandle)) return false;
        return true;
      });

      return edges.length === state.edges.length ? { nodes } : { nodes, edges };
    });
  },

  clearSelection: () => {
    set((state) => ({
      selectedNodeId: null,
      nodes: state.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)),
    }));
  },

  deleteNode: (nodeId) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    }));
  },

  // Drives the animated status dots and the header progress bar.
  setRunning: (running) => set({ running }),
}));
