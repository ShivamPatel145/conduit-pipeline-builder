# Conduit — AI Pipeline Builder

A visual builder for composing AI workflow pipelines: drag nodes onto a canvas,
wire them together, and validate the result.

The main design choice is a **declarative node registry**: every node type is
one data object, and a single generic component renders all of them. Adding a
node is a few lines in one file — no new component, no duplicated handle wiring,
no copy-pasted styling.

---

## Quick start

### Frontend

```bash
cd frontend
npm install
npm start            # http://localhost:3000
```

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # optional
pip install -r requirements.txt
python -m uvicorn main:app --reload                  # http://localhost:8000
```

With both running, build a pipeline and press **Run pipeline**. The frontend
POSTs the graph to the backend and shows the result. If the backend isn't
running, the app falls back to an equivalent client-side analysis and tells you
so — the UI never dead-ends.

> The frontend reads the API base URL from `REACT_APP_API_BASE_URL` and defaults
> to `http://localhost:8000`.

---

## Features

### Node abstraction

`frontend/src/nodes/registry.js` is the single source of truth. Each node type
is a declarative definition:

```js
{
  type: 'llm',
  label: 'LLM',
  group: 'Intelligence',
  accent: 'violet',
  icon: 'ai',
  defaults: { model: 'gpt-4o-mini', temperature: 0.7 },
  fields: [
    { name: 'model', label: 'Model', type: 'select', options: [...] },
    { name: 'temperature', label: 'Temperature', type: 'slider', min: 0, max: 1, step: 0.1 },
  ],
  handles: {
    targets: [{ id: 'system', label: 'system' }, { id: 'prompt', label: 'prompt' }],
    sources: [{ id: 'response', label: 'response' }],
  },
  requiredInputs: ['prompt'],
}
```

One generic component, `nodes/BaseNode.js`, reads a definition and renders the
header, the configuration fields, and the input/output handles. The node
library, inspector, validation, theming, and ReactFlow registration all read
from the same definitions, so a node is described in exactly one place.

A field schema (`text`, `textarea`, `select`, `slider`, `toggle`, `number`,
`variables`, `note`) is rendered by `nodes/fields/Field.js` at two densities:
compact on the node, roomier in the inspector. A field is declared once and
appears correctly in both.

Nine node types ship, each just a registry entry: **Input**, **Output**,
**LLM**, **Text**, **API Request** (HTTP), **Knowledge Base**, **Filter**,
**Math**, and **Condition**.

> Adding a node type is one object appended to `DEFINITIONS`. It then shows up in
> the library (in its declared group), is draggable, renders with the correct
> fields and handles, participates in validation, and is themed — with no other
> edits.

### Design system

Design tokens live as data in `frontend/src/theme/tokens.js` (two themes, accent
palette, spacing, radii, elevation, type). `theme/useTheme.js` writes the active
palette as CSS custom properties on the app root, so every component — and
ReactFlow's own CSS — reads `var(--…)` and restyles on theme switch. Light and
dark both persist to `localStorage`.

The chrome (top bar, node library, inspector, validation modal, canvas controls,
minimap) stays consistent because shared atoms in `components/ui` define the
button/badge/status styles once.

### Text node

Implemented in the Text node definition plus two helpers:

- **Auto-resize.** Height grows with content via `nodes/fields/AutoTextArea.js`
  (a `ResizeObserver`-backed textarea). Width grows with the longest line:
  `lib/measure.js` measures text on a shared canvas context and `BaseNode`
  clamps the node width between sensible min/max.
- **Dynamic variables.** `lib/variables.js` parses `{{ variable }}` tokens —
  accepting only valid JS identifiers, de-duplicated in first-seen order, with
  dotted paths resolving to their leading identifier. The Text node's
  `deriveHandles(data)` turns each detected variable into a left-side input
  handle, so typing `{{ userName }}` immediately adds a `userName` input port.
  The inspector shows the detected variables as live chips.

### Backend integration

Pressing **Run pipeline**:

1. `lib/submit.js` serializes the graph to a minimal payload.
2. `lib/api.js` POSTs it to `POST /pipelines/parse`.
3. The backend (`backend/main.py`) returns `{ num_nodes, num_edges, is_dag }`,
   where `is_dag` is a real cycle check (Kahn topological sort).
4. `components/ValidationModal.js` presents the result as a modal: a clear
   headline, the three figures, and a list of layered checks.

The three numbers always come from the backend. Richer feedback (orphans,
missing inputs, output presence) is layered on top from a local analysis, which
also serves as a graceful offline fallback.

---

## Architecture

```
frontend/src
├── theme/            design system as data (tokens) + theme provider
├── store/            zustand store: graph state, node-id allocation, selection
├── nodes/
│   ├── registry.js   ★ the node abstraction — every node type as data
│   ├── BaseNode.js   ★ the one generic node renderer
│   ├── nodeTypes.js  generated ReactFlow type map (all → BaseNode)
│   ├── icons.js      stroke-based icon set
│   └── fields/       declarative field renderer + auto-resizing textarea
├── lib/
│   ├── variables.js  {{ variable }} parser
│   ├── measure.js    text measurement for width auto-resize
│   ├── validate.js   DAG check, per-node status, pipeline analysis
│   ├── api.js        backend client
│   └── submit.js     serialize → submit → shape result
├── canvas/           ReactFlow wrapper, custom edge, zoom controls
├── components/       top bar, node library, inspector, modal, empty state, ui atoms
├── App.js            composition + run orchestration
└── index.js          providers (theme + ReactFlow)

backend
├── main.py           FastAPI: POST /pipelines/parse, real DAG detection, CORS
└── requirements.txt
```

### Design decisions

- **Registry-first.** All node types live in one file and every surface derives
  from it, which is what makes "add a node in a few lines" actually hold.
- **Design system as data.** Themes are CSS variables emitted from a token file,
  so visuals are retunable in one place and ReactFlow inherits them too.
- **Narrow store subscriptions.** Components select only the state they need, so
  editing one node's field doesn't re-render the canvas.
- **Backend trusted, client resilient.** The three official figures come from the
  server; the local analysis enriches the UI and keeps the app usable offline.
- **Accessibility & motion.** Keyboard focus rings, ARIA labels on icon buttons
  and the modal, and a `prefers-reduced-motion` path that disables animation.

---

## Tech

React 18 · ReactFlow 11 · Zustand 4 · FastAPI · Pydantic v2. No CSS framework —
styling is design-system CSS variables plus a small global stylesheet.
