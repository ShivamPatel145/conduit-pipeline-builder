// Tests for connection validation: self-loops, duplicates and single-input
// handle enforcement, while allowing valid fan-out.

import { useStore } from './useStore';

// Reset the store to a known graph before each test.
function seed(nodes = [], edges = []) {
  useStore.setState({ nodes, edges, nodeCounters: {}, selectedNodeId: null, running: false });
}

const node = (id, type = 'text') => ({ id, type, position: { x: 0, y: 0 }, data: {} });

describe('isValidConnection', () => {
  beforeEach(() => {
    seed(
      [node('input-1', 'customInput'), node('llm-1', 'llm'), node('text-1', 'text')],
      [{ id: 'e0', source: 'input-1', sourceHandle: 'input-1-value', target: 'llm-1', targetHandle: 'llm-1-prompt' }]
    );
  });

  const valid = (c) => useStore.getState().isValidConnection(c);

  test('rejects self-loops', () => {
    expect(
      valid({ source: 'llm-1', target: 'llm-1', sourceHandle: 'llm-1-response', targetHandle: 'llm-1-system' })
    ).toBe(false);
  });

  test('rejects an exact duplicate edge', () => {
    expect(
      valid({ source: 'input-1', target: 'llm-1', sourceHandle: 'input-1-value', targetHandle: 'llm-1-prompt' })
    ).toBe(false);
  });

  test('rejects a second connection into an already-occupied input handle', () => {
    expect(
      valid({ source: 'text-1', target: 'llm-1', sourceHandle: 'text-1-output', targetHandle: 'llm-1-prompt' })
    ).toBe(false);
  });

  test('allows a connection into a different, free input handle', () => {
    expect(
      valid({ source: 'text-1', target: 'llm-1', sourceHandle: 'text-1-output', targetHandle: 'llm-1-system' })
    ).toBe(true);
  });

  test('allows one source to fan out to multiple targets', () => {
    expect(
      valid({ source: 'input-1', target: 'text-1', sourceHandle: 'input-1-value', targetHandle: 'text-1-name' })
    ).toBe(true);
  });

  test('rejects connections missing a source or target', () => {
    expect(valid({ source: '', target: 'llm-1', sourceHandle: null, targetHandle: 'llm-1-system' })).toBe(false);
    expect(valid({ source: 'input-1', target: '', sourceHandle: 'input-1-value', targetHandle: null })).toBe(false);
  });
});

describe('onConnect respects validation', () => {
  test('does not add an edge that violates the single-input rule', () => {
    seed(
      [node('input-1', 'customInput'), node('input-2', 'customInput'), node('llm-1', 'llm')],
      [{ id: 'e0', source: 'input-1', sourceHandle: 'input-1-value', target: 'llm-1', targetHandle: 'llm-1-prompt' }]
    );
    useStore.getState().onConnect({
      source: 'input-2',
      sourceHandle: 'input-2-value',
      target: 'llm-1',
      targetHandle: 'llm-1-prompt',
    });
    expect(useStore.getState().edges).toHaveLength(1); // unchanged
  });

  test('adds a valid edge', () => {
    seed([node('input-1', 'customInput'), node('llm-1', 'llm')], []);
    useStore.getState().onConnect({
      source: 'input-1',
      sourceHandle: 'input-1-value',
      target: 'llm-1',
      targetHandle: 'llm-1-prompt',
    });
    expect(useStore.getState().edges).toHaveLength(1);
  });
});

describe('updateNodeField prunes edges to removed dynamic handles', () => {
  test('removing a Text variable drops the edge wired to its handle', () => {
    seed(
      [node('input-1', 'customInput'), { ...node('text-1', 'text'), data: { text: '{{ city }}' } }],
      [{ id: 'e0', source: 'input-1', sourceHandle: 'input-1-value', target: 'text-1', targetHandle: 'text-1-city' }]
    );
    // Edit the text so the {{ city }} variable (and its handle) disappears.
    useStore.getState().updateNodeField('text-1', 'text', 'no variables');
    expect(useStore.getState().edges).toHaveLength(0);
  });

  test('keeps edges whose variables still exist', () => {
    seed(
      [node('input-1', 'customInput'), { ...node('text-1', 'text'), data: { text: '{{ city }} {{ name }}' } }],
      [
        { id: 'e0', source: 'input-1', sourceHandle: 'input-1-value', target: 'text-1', targetHandle: 'text-1-city' },
        { id: 'e1', source: 'input-1', sourceHandle: 'input-1-value', target: 'text-1', targetHandle: 'text-1-name' },
      ]
    );
    useStore.getState().updateNodeField('text-1', 'text', 'Hello {{ name }}');
    const remaining = useStore.getState().edges.map((e) => e.id);
    expect(remaining).toEqual(['e1']); // city edge pruned, name edge kept
  });
});
