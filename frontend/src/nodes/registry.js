// Every node type is one definition object in the list below. BaseNode renders
// all of them, and the library, inspector, validation and theming read from here
// too, so adding a node type is just a matter of appending another entry.
//
// A definition has: type/label/group/role/accent/icon, `defaults` + `fields`
// (the config schema), `handles` (or `deriveHandles(data)` for dynamic nodes like
// Text), and `requiredInputs` (handle ids that must be wired for "ready" status).
// Field types: text, textarea, select, slider, toggle, number, variables, note.

import { ACCENTS } from '../theme/tokens';
import { parseVariables } from '../lib/variables';

// An array (not a map) so authoring order drives the library grouping order.
// The type -> definition lookup is built from this below.
const DEFINITIONS = [
  // Sources
  {
    type: 'customInput',
    label: 'Input',
    group: 'Sources',
    role: 'source',
    accent: 'emerald',
    icon: 'input',
    description: 'Bring data into the pipeline',
    keywords: ['input', 'source', 'entry', 'variable'],
    defaults: { name: 'input', dataType: 'Text' },
    fields: [
      { name: 'name', label: 'Name', type: 'text', placeholder: 'input_name', mono: true },
      { name: 'dataType', label: 'Type', type: 'select', options: ['Text', 'File', 'JSON'] },
    ],
    handles: { targets: [], sources: [{ id: 'value', label: 'value' }] },
    requiredInputs: [],
  },

  {
    type: 'http',
    label: 'API Request',
    group: 'Sources',
    role: 'source',
    accent: 'rose',
    icon: 'http',
    description: 'Fetch data from an HTTP endpoint',
    keywords: ['api', 'http', 'fetch', 'request', 'rest', 'url', 'webhook'],
    defaults: { method: 'GET', url: 'https://api.example.com/v1', auth: 'None' },
    fields: [
      { name: 'method', label: 'Method', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE'] },
      { name: 'url', label: 'Endpoint', type: 'text', placeholder: 'https://api.example.com/v1', mono: true },
      { name: 'auth', label: 'Auth', type: 'select', options: ['None', 'Bearer token', 'API key'], inspectorOnly: true },
    ],
    handles: {
      // Optional upstream body; the call yields a response or an error branch.
      targets: [{ id: 'body', label: 'body' }],
      sources: [{ id: 'response', label: 'response' }, { id: 'error', label: 'error' }],
    },
    requiredInputs: [],
  },

  // Intelligence
  {
    type: 'llm',
    label: 'LLM',
    group: 'Intelligence',
    role: 'transform',
    accent: 'violet',
    icon: 'ai',
    description: 'Run a large language model',
    keywords: ['llm', 'ai', 'gpt', 'claude', 'model', 'prompt', 'completion'],
    defaults: { model: 'GPT-4o', temperature: 0.7, maxTokens: 1024 },
    fields: [
      {
        name: 'model',
        label: 'Model',
        type: 'select',
        options: ['GPT-4o', 'GPT-4o mini', 'Claude 3.5 Sonnet', 'Claude 3 Opus', 'Llama 3 70B', 'Mistral Large'],
      },
      { name: 'temperature', label: 'Temperature', type: 'slider', min: 0, max: 1, step: 0.1 },
      { name: 'maxTokens', label: 'Max tokens', type: 'number', min: 1, max: 32768, step: 1, inspectorOnly: true },
    ],
    handles: {
      targets: [{ id: 'system', label: 'system' }, { id: 'prompt', label: 'prompt' }],
      sources: [{ id: 'response', label: 'response' }],
    },
    requiredInputs: ['prompt'],
  },

  {
    type: 'knowledge',
    label: 'Knowledge Base',
    group: 'Intelligence',
    role: 'transform',
    accent: 'sky',
    icon: 'knowledge',
    description: 'Semantic search over documents',
    keywords: ['knowledge', 'vector', 'embedding', 'search', 'rag', 'retrieval', 'documents'],
    defaults: { index: 'Company docs', topK: 4, threshold: 0.7 },
    fields: [
      { name: 'index', label: 'Index', type: 'select', options: ['Company docs', 'Support tickets', 'Product specs', 'Web crawl'] },
      { name: 'topK', label: 'Results (top-k)', type: 'slider', min: 1, max: 20, step: 1 },
      { name: 'threshold', label: 'Min similarity', type: 'slider', min: 0, max: 1, step: 0.05, inspectorOnly: true },
    ],
    handles: {
      targets: [{ id: 'query', label: 'query' }],
      sources: [{ id: 'results', label: 'results' }],
    },
    requiredInputs: ['query'],
  },

  // Transform
  {
    type: 'text',
    label: 'Text',
    group: 'Transform',
    role: 'transform',
    accent: 'blue',
    icon: 'text',
    description: 'Compose templated text',
    keywords: ['text', 'template', 'string', 'prompt', 'compose', 'variable'],
    defaults: { text: '{{ input }}' },
    fields: [
      {
        name: 'text',
        label: 'Template',
        type: 'textarea',
        mono: true,
        autoResize: true,
        placeholder: 'Write text, use {{ variable }} to add inputs…',
        // Inspector shows the same control with a taller default + the
        // detected-variables readout (added as a separate field below).
      },
      { name: '__variables', label: 'Detected variables', type: 'variables', inspectorOnly: true, source: 'text' },
    ],
    // Dynamic topology: every {{ variable }} becomes a left-side input handle.
    deriveHandles: (data) => ({
      targets: parseVariables(data?.text).map((name) => ({ id: name, label: name })),
      sources: [{ id: 'output', label: 'output' }],
    }),
    // Content-driven sizing: the node grows in width with its longest line
    // (height is handled by the auto-resizing textarea) — Part 3.
    sizing: { autosizeFrom: 'text', minWidth: 268, maxWidth: 440, mono: true },
    requiredInputs: [],
  },

  {
    type: 'filter',
    label: 'Filter',
    group: 'Transform',
    role: 'transform',
    accent: 'teal',
    icon: 'filter',
    description: 'Keep items matching a rule',
    keywords: ['filter', 'condition', 'where', 'match', 'rule'],
    defaults: { expression: 'item.score > 0.5' },
    fields: [
      { name: 'expression', label: 'Keep when', type: 'textarea', mono: true, rows: 2, placeholder: 'item.score > 0.5' },
    ],
    handles: {
      targets: [{ id: 'input', label: 'input' }],
      sources: [{ id: 'output', label: 'output' }],
    },
    requiredInputs: ['input'],
  },

  {
    type: 'math',
    label: 'Math',
    group: 'Transform',
    role: 'transform',
    accent: 'lime',
    icon: 'math',
    description: 'Evaluate a numeric expression',
    keywords: ['math', 'calc', 'expression', 'number', 'compute', 'formula'],
    defaults: { expression: 'a + b' },
    fields: [
      { name: 'expression', label: 'Expression', type: 'text', mono: true, placeholder: 'a + b' },
      { name: 'precision', label: 'Decimal places', type: 'number', min: 0, max: 10, step: 1, inspectorOnly: true, default: 2 },
    ],
    handles: {
      targets: [{ id: 'a', label: 'a' }, { id: 'b', label: 'b' }],
      sources: [{ id: 'result', label: 'result' }],
    },
    requiredInputs: [],
  },

  // Logic
  {
    type: 'condition',
    label: 'Condition',
    group: 'Logic',
    role: 'transform',
    accent: 'orchid',
    icon: 'condition',
    description: 'Branch the pipeline true / false',
    keywords: ['condition', 'if', 'branch', 'route', 'logic', 'switch'],
    defaults: { operator: 'is equal to', compareTo: '' },
    fields: [
      {
        name: 'operator',
        label: 'Operator',
        type: 'select',
        options: ['is equal to', 'is not equal to', 'is greater than', 'is less than', 'contains', 'is empty'],
      },
      { name: 'compareTo', label: 'Compare to', type: 'text', placeholder: 'value' },
    ],
    handles: {
      targets: [{ id: 'value', label: 'value' }],
      sources: [{ id: 'true', label: 'true' }, { id: 'false', label: 'false' }],
    },
    requiredInputs: ['value'],
  },

  // Destinations
  {
    type: 'customOutput',
    label: 'Output',
    group: 'Destinations',
    role: 'sink',
    accent: 'amber',
    icon: 'output',
    description: 'Expose a pipeline result',
    keywords: ['output', 'result', 'sink', 'return', 'destination'],
    defaults: { name: 'output', dataType: 'Text' },
    fields: [
      { name: 'name', label: 'Name', type: 'text', placeholder: 'output_name', mono: true },
      { name: 'dataType', label: 'Type', type: 'select', options: ['Text', 'Image', 'JSON', 'File'] },
    ],
    handles: { targets: [{ id: 'value', label: 'value' }], sources: [] },
    requiredInputs: ['value'],
  },
];

// Derived lookups & helpers

const REGISTRY = Object.freeze(
  DEFINITIONS.reduce((acc, def) => {
    acc[def.type] = def;
    return acc;
  }, {}),
);

/** All node types, in authoring order. */
export const NODE_TYPES = DEFINITIONS.map((d) => d.type);

/** Get a single definition by type. */
export function getNodeDefinition(type) {
  return REGISTRY[type] || null;
}

/** Resolve a definition's accent token to a concrete hex color. */
export function getNodeAccent(type) {
  const def = REGISTRY[type];
  return (def && ACCENTS[def.accent]) || ACCENTS.emerald;
}

// ReactFlow needs unique handle ids per node, otherwise edge wiring is ambiguous.
// Sources are reserved first (they're author-defined), so a Text node variable
// named `{{ output }}` can't clash with the static `output` source. First id wins.
function dedupeHandles(targets, sources) {
  const seen = new Set();
  const uniqSources = [];
  for (const h of sources) {
    if (seen.has(h.id)) continue;
    seen.add(h.id);
    uniqSources.push(h);
  }
  // Targets must avoid each other and any reserved source id.
  const uniqTargets = [];
  for (const h of targets) {
    if (seen.has(h.id)) continue;
    seen.add(h.id);
    uniqTargets.push(h);
  }
  return { targets: uniqTargets, sources: uniqSources };
}

// Handles for the current data: dynamic via `deriveHandles` (Text node) or the
// static `handles`. Always deduped.
export function getNodeHandles(type, data) {
  const def = REGISTRY[type];
  if (!def) return { targets: [], sources: [] };
  if (typeof def.deriveHandles === 'function') {
    const derived = def.deriveHandles(data || {});
    return dedupeHandles(derived.targets || [], derived.sources || []);
  }
  return dedupeHandles(def.handles?.targets || [], def.handles?.sources || []);
}

/** Library groups, in authoring order, each with its node definitions. */
export function getLibraryGroups() {
  const order = [];
  const byGroup = new Map();
  DEFINITIONS.forEach((def) => {
    if (!byGroup.has(def.group)) {
      byGroup.set(def.group, []);
      order.push(def.group);
    }
    byGroup.get(def.group).push(def);
  });
  return order.map((name) => ({ name, items: byGroup.get(name) }));
}

export default REGISTRY;
