// Tests for the node registry: static handle exposure, dynamic Text-node handle
// generation from {{ variables }}, and the handle-id collision guard.

import { getNodeHandles, getNodeDefinition, NODE_TYPES } from './registry';

const ids = (handles) => handles.map((h) => h.id);

describe('registry definitions', () => {
  test('includes the core node types plus the extra ones', () => {
    ['customInput', 'customOutput', 'llm', 'text'].forEach((t) => {
      expect(NODE_TYPES).toContain(t);
    });
    expect(NODE_TYPES.length).toBeGreaterThanOrEqual(9);
  });

  test('every type resolves to a definition', () => {
    NODE_TYPES.forEach((t) => {
      expect(getNodeDefinition(t)).not.toBeNull();
    });
  });
});

describe('getNodeHandles - static nodes', () => {
  test('the LLM node exposes its declared input/output handles', () => {
    const { targets, sources } = getNodeHandles('llm', {});
    expect(ids(targets)).toEqual(['system', 'prompt']);
    expect(ids(sources)).toEqual(['response']);
  });

  test('the Input node has no targets and one source', () => {
    const { targets, sources } = getNodeHandles('customInput', {});
    expect(targets).toHaveLength(0);
    expect(ids(sources)).toEqual(['value']);
  });
});

describe('getNodeHandles - dynamic Text node', () => {
  test('generates one input handle per {{ variable }}', () => {
    const { targets, sources } = getNodeHandles('text', { text: '{{ a }} and {{ b }}' });
    expect(ids(targets)).toEqual(['a', 'b']);
    expect(ids(sources)).toEqual(['output']); // static source preserved
  });

  test('updates handles as the template text changes', () => {
    expect(ids(getNodeHandles('text', { text: 'no vars' }).targets)).toEqual([]);
    expect(ids(getNodeHandles('text', { text: '{{ only }}' }).targets)).toEqual(['only']);
  });

  test('de-duplicates repeated variables into a single handle', () => {
    const { targets } = getNodeHandles('text', { text: '{{ x }} {{ x }} {{ y }}' });
    expect(ids(targets)).toEqual(['x', 'y']);
  });
});

describe('getNodeHandles - collision guard', () => {
  test('a variable named like the static source does NOT create a duplicate handle', () => {
    // The Text node has a static source handle "output". Typing {{ output }}
    // must not produce a colliding input handle with the same id.
    const { targets, sources } = getNodeHandles('text', { text: 'Echo {{ output }}' });
    expect(ids(sources)).toEqual(['output']); // static source wins
    expect(ids(targets)).not.toContain('output'); // colliding variable dropped
  });

  test('non-colliding variables alongside a collision still work', () => {
    const { targets, sources } = getNodeHandles('text', { text: '{{ output }} {{ name }}' });
    expect(ids(sources)).toEqual(['output']);
    expect(ids(targets)).toEqual(['name']); // only the non-colliding var becomes a handle
  });

  test('all handle ids are unique within a node', () => {
    const { targets, sources } = getNodeHandles('text', { text: '{{ output }} {{ a }} {{ a }}' });
    const all = [...ids(targets), ...ids(sources)];
    expect(new Set(all).size).toBe(all.length);
  });
});
