# Conduit — Frontend

React + ReactFlow client for the Conduit pipeline builder. See the
[project README](../README.md) for architecture and how the four assessment
parts are addressed.

```bash
npm install
npm start     # http://localhost:3000
```

The API base URL is read from `REACT_APP_API_BASE_URL` (default
`http://localhost:8000`).

## Adding a node type

Append one definition to `src/nodes/registry.js`. That's it — the library,
inspector, validation, theming, and canvas all pick it up automatically. The
generic `src/nodes/BaseNode.js` renders it.
