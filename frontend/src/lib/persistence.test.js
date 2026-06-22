// Round-trip and validation tests for snapshot/import/export and the
// localStorage autosave helpers.

import {
  snapshot,
  normalizeGraph,
  toPipelineJson,
  parsePipelineFile,
  saveToStorage,
  loadFromStorage,
} from './persistence';

const sampleNodes = [
  { id: 'customInput-1', type: 'customInput', position: { x: 10, y: 20 }, data: { name: 'in' }, selected: true },
  { id: 'text-1', type: 'text', position: { x: 200, y: 40 }, data: { text: '{{ in }}' } },
];
const sampleEdges = [
  {
    id: 'e1',
    source: 'customInput-1',
    target: 'text-1',
    sourceHandle: 'customInput-1-value',
    targetHandle: 'text-1-in',
    // transient styling that must not survive a snapshot
    animated: true,
    style: { stroke: '#fff' },
  },
];

describe('snapshot', () => {
  test('keeps portable fields and strips transient ones', () => {
    const snap = snapshot({ nodes: sampleNodes, edges: sampleEdges, workflowName: 'My flow' });
    expect(snap.name).toBe('My flow');
    expect(snap.nodes[0]).toEqual({
      id: 'customInput-1',
      type: 'customInput',
      position: { x: 10, y: 20 },
      data: { name: 'in' },
    });
    expect(snap.nodes[0].selected).toBeUndefined();
    expect(snap.edges[0]).toEqual({
      id: 'e1',
      source: 'customInput-1',
      target: 'text-1',
      sourceHandle: 'customInput-1-value',
      targetHandle: 'text-1-in',
    });
    expect(snap.edges[0].animated).toBeUndefined();
  });
});

describe('round-trip', () => {
  test('export then parse yields the same graph', () => {
    const snap = snapshot({ nodes: sampleNodes, edges: sampleEdges, workflowName: 'My flow' });
    const json = toPipelineJson(snap);
    expect(JSON.parse(json).conduit).toBe(1); // versioned envelope

    const parsed = parsePipelineFile(json);
    expect(parsed.name).toBe('My flow');
    expect(parsed.nodes).toHaveLength(2);
    expect(parsed.edges).toHaveLength(1);
    expect(parsed.nodes.map((n) => n.id)).toEqual(['customInput-1', 'text-1']);
  });
});

describe('normalizeGraph validation', () => {
  test('throws on a non-pipeline object', () => {
    expect(() => normalizeGraph({ foo: 'bar' })).toThrow();
    expect(() => normalizeGraph(null)).toThrow();
  });

  test('drops nodes of unknown types', () => {
    const g = normalizeGraph({
      nodes: [
        { id: 'text-1', type: 'text', data: {} },
        { id: 'bogus-1', type: 'notARealType', data: {} },
      ],
      edges: [],
    });
    expect(g.nodes.map((n) => n.id)).toEqual(['text-1']);
  });

  test('prunes edges whose endpoints are missing', () => {
    const g = normalizeGraph({
      nodes: [{ id: 'text-1', type: 'text', data: {} }],
      edges: [
        { id: 'e1', source: 'text-1', target: 'ghost-9' }, // ghost target -> dropped
        { id: 'e2', source: 'text-1', target: 'text-1' }, // both present -> kept
      ],
    });
    expect(g.edges.map((e) => e.id)).toEqual(['e2']);
  });

  test('defaults a missing/blank name', () => {
    const g = normalizeGraph({ nodes: [], edges: [] });
    expect(g.name).toBe('Imported pipeline');
  });
});

describe('parsePipelineFile', () => {
  test('throws a friendly error on invalid JSON', () => {
    expect(() => parsePipelineFile('{not json')).toThrow(/valid JSON/i);
  });
});

describe('localStorage autosave', () => {
  beforeEach(() => window.localStorage.clear());

  test('save then load round-trips the graph', () => {
    const snap = snapshot({ nodes: sampleNodes, edges: sampleEdges, workflowName: 'Persisted' });
    expect(saveToStorage(snap)).toBe(true);
    const loaded = loadFromStorage();
    expect(loaded.name).toBe('Persisted');
    expect(loaded.nodes).toHaveLength(2);
    expect(loaded.edges).toHaveLength(1);
  });

  test('returns null when nothing is stored', () => {
    expect(loadFromStorage()).toBeNull();
  });
});
