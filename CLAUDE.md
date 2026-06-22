# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Conduit Pipeline Builder

A visual builder for AI workflow pipelines: drag nodes onto a canvas, wire them
together, validate the result. React + ReactFlow frontend, FastAPI backend.

```
conduit-pipeline-builder/
├── frontend/   React 18 + ReactFlow 11 + Zustand 4 (Create React App)
└── backend/    FastAPI + Pydantic v2
```

## Commands

### Frontend (run from `frontend/`)
```bash
npm install
npm start                       # dev server at http://localhost:3000
npm run build                   # production build
npm test                        # Jest (watch mode) — CRA / react-scripts
CI=true npm test                # run once, non-interactive
npm test -- variables.test.js   # run a single test file
npm test -- -t "parseVariables" # run tests matching a name
```
Lint runs through `react-scripts` (ESLint `react-app` config); there is no
separate lint script — warnings surface in the dev server and build output.

### Backend (run from `backend/`)
```bash
pip install -r requirements.txt
uvicorn main:app --reload                                   # http://localhost:8000

pip install -r requirements.txt -r requirements-dev.txt     # adds pytest + httpx
pytest                                                       # all backend tests
pytest test_main.py -k is_dag                                # a single test / pattern
```

Both servers must be running for **Run pipeline** to hit the real backend. If the
backend is offline the frontend falls back to an equivalent client-side analysis
and flags the result as offline — the UI never dead-ends.

The frontend reads the API base URL from `REACT_APP_API_BASE_URL` (see
`frontend/.env.example`), defaulting to `http://localhost:8000`.

## Architecture — the big picture

**The registry is the single source of truth for nodes.** Every node type is one
declarative data object in [registry.js](frontend/src/nodes/registry.js)
(`DEFINITIONS`). A definition carries identity (type/label/group/role/accent/icon),
data (`defaults` + a `fields` config schema), topology (`handles`, or
`deriveHandles(data)` for dynamic nodes), and validity (`requiredInputs`). From
that one object, *everything else derives*:

- [BaseNode.js](frontend/src/nodes/BaseNode.js) — one generic component renders
  **all** node types (header, fields, handles).
- [nodeTypes.js](frontend/src/nodes/nodeTypes.js) — maps every type → `BaseNode`
  for ReactFlow (generated, never hand-edited).
- The node library, inspector, theming, and validation all read the same defs.

**To add a node type, append one object to `DEFINITIONS`** — no new component, no
handle wiring, no styling. It then appears in the library, is draggable, renders
with correct fields/handles, is themed, and participates in validation.

**The store is registry-aware in exactly one place.**
[useStore.js](frontend/src/store/useStore.js) (Zustand) owns nodes, edges,
human-readable id allocation (`text-3`), selection, and the `running` flag. It
touches the registry only to seed a new node's `data` from `defaults`. Components
subscribe to narrow slices so editing one node's field doesn't re-render the
canvas. The store also drops dangling edges when a dynamic node's
`deriveHandles` output changes (e.g. removing a `{{ variable }}`).

**Backend trusted for the three official numbers; client resilient.** Run flow:
[submit.js](frontend/src/lib/submit.js) serializes the graph →
[api.js](frontend/src/lib/api.js) POSTs to `POST /pipelines/parse` →
[main.py](backend/main.py) returns `{num_nodes, num_edges, is_dag}` (`is_dag` via
Kahn's topological sort). The frontend takes those three numbers from the server
but layers richer UI checks (orphans, missing inputs, output presence) from
[validate.js](frontend/src/lib/validate.js), which also serves as the offline
fallback. `validate.js` deliberately re-implements the same Kahn's algorithm as
the backend — **keep the two cycle checks consistent** (both dedupe node ids via
a set). [ValidationModal.js](frontend/src/components/ValidationModal.js) renders
the result.

## Conventions & gotchas

- **Handle id qualification.** ReactFlow stores a node's handle as
  `${nodeId}-${handleId}` on `edge.sourceHandle`/`edge.targetHandle`, but node
  ids themselves contain dashes (`text-3`). Always go through `qualifyHandle` /
  `stripNodeId` in [handles.js](frontend/src/lib/handles.js) — never hand-build
  or string-split these.
- **One wire format.** `cleanNode`/`cleanEdge` in
  [persistence.js](frontend/src/lib/persistence.js) define the portable graph
  shape; `submit.js` reuses them so the submitted payload and a saved/exported
  file can never describe different graphs. Styling (edge color, etc.) is
  re-derived from the registry on load, not persisted.
- **Text node is the dynamic case.** It has no static `handles`; instead
  `deriveHandles(data)` turns each `{{ variable }}` (parsed by
  [variables.js](frontend/src/lib/variables.js)) into a left-side input handle.
  Width auto-sizes from content via [measure.js](frontend/src/lib/measure.js).
- **Theming is data → CSS variables.** `theme/tokens.js` holds the design system;
  `theme/useTheme.js` emits the active palette as CSS custom properties on the
  app root, so components and ReactFlow's own CSS read `var(--…)`. No CSS
  framework. Light/dark persist to `localStorage`.
- **CORS** in `main.py` allows any localhost port via regex (CRA may fall back to
  3001/etc.), so the integration works without per-machine edits.

## Environment
- Node 18+, npm 9+; Python 3.9+
- No dependencies beyond `package.json` / `requirements.txt`
