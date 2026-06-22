// Tests for the client-side graph analysis: DAG detection (mirrors the backend)
// and per-node status derived from the registry's requiredInputs.

import { isDag, getNodeStatus, analyzePipeline } from './validate';

const nodes = (ids, type = 'text') => ids.map((id) => ({ id, type }));
const edges = (pairs) =>
  pairs.map(([source, target], i) => ({ id: `e${i}`, source, target }));

describe('isDag', () => {
  test('a simple chain is acyclic', () => {
    expect(isDag(nodes(['a', 'b', 'c']), edges([['a', 'b'], ['b', 'c']]))).toBe(true);
  });

  test('a node graph with no edges is acyclic', () => {
    expect(isDag(nodes(['a', 'b', 'c']), [])).toBe(true);
  });

  test('an empty graph is acyclic', () => {
    expect(isDag([], [])).toBe(true);
  });

  test('a two-node mutual cycle is detected', () => {
    expect(isDag(nodes(['a', 'b']), edges([['a', 'b'], ['b', 'a']]))).toBe(false);
  });

  test('a self-loop is a cycle', () => {
    expect(isDag(nodes(['a']), edges([['a', 'a']]))).toBe(false);
  });

  test('a longer cycle is detected', () => {
    expect(
      isDag(nodes(['a', 'b', 'c', 'd']), edges([['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'b']]))
    ).toBe(false);
  });

  test('edges to unknown nodes are ignored (treated as dangling)', () => {
    expect(isDag(nodes(['a', 'b']), edges([['a', 'x']]))).toBe(true);
  });

  test('a diamond (shared dependency) is acyclic', () => {
    expect(
      isDag(nodes(['a', 'b', 'c', 'd']), edges([['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd']]))
    ).toBe(true);
  });
});

describe('getNodeStatus', () => {
  test('shows "running" while the pipeline is running, regardless of wiring', () => {
    const node = { id: 'llm-1', type: 'llm', data: {} };
    expect(getNodeStatus(node, [], true)).toBe('running');
  });

  test('an LLM with no prompt connection is in error (required input missing)', () => {
    const node = { id: 'llm-1', type: 'llm', data: {} };
    expect(getNodeStatus(node, [])).toBe('error');
  });

  test('an LLM with its required prompt connected is ready', () => {
    const node = { id: 'llm-1', type: 'llm', data: {} };
    const wired = [{ id: 'e0', source: 'input-1', target: 'llm-1', targetHandle: 'llm-1-prompt' }];
    expect(getNodeStatus(node, wired)).toBe('ready');
  });

  test('an unconnected source node is idle (valid but not contributing)', () => {
    const node = { id: 'input-1', type: 'customInput', data: {} };
    expect(getNodeStatus(node, [])).toBe('idle');
  });

  test('a connected source node is ready', () => {
    const node = { id: 'input-1', type: 'customInput', data: {} };
    const wired = [{ id: 'e0', source: 'input-1', target: 'llm-1' }];
    expect(getNodeStatus(node, wired)).toBe('ready');
  });
});

describe('analyzePipeline', () => {
  test('reports the official counts and a valid DAG for a small pipeline', () => {
    const n = [
      { id: 'input-1', type: 'customInput', data: {} },
      { id: 'output-1', type: 'customOutput', data: {} },
    ];
    const e = [{ id: 'e0', source: 'input-1', target: 'output-1', targetHandle: 'output-1-value' }];
    const result = analyzePipeline(n, e);
    expect(result.num_nodes).toBe(2);
    expect(result.num_edges).toBe(1);
    expect(result.is_dag).toBe(true);
    expect(result.outputs).toBe(1);
  });

  test('flags a cyclic pipeline as not a DAG', () => {
    const n = nodes(['a', 'b']);
    const e = edges([['a', 'b'], ['b', 'a']]);
    expect(analyzePipeline(n, e).is_dag).toBe(false);
  });
});
