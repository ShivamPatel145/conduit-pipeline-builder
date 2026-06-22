// Design tokens. The two themes are emitted as CSS custom properties on the app
// root (see useTheme) and the accent palette is used by the node registry, so
// the look of the app can be retuned from this one file.

// Each key becomes a CSS variable on the root, so any component (or ReactFlow's
// own CSS) can read e.g. var(--bg-panel) and follow theme changes.
export const THEMES = {
  dark: {
    '--bg-app': '#0a0c11',
    '--bg-canvas': '#0c0e14',
    '--bg-panel': '#12141c',
    '--bg-elev': '#171a23',
    '--bg-hover': '#1d212c',
    '--bg-field': '#0e1016',
    '--border': '#23262f',
    '--border-strong': '#323744',
    '--text': '#e8eaf0',
    '--text-dim': '#969db0',
    '--text-faint': '#5d6473',
    '--accent': '#6366f1',
    '--accent-text': '#ffffff',
    '--accent-soft': 'rgba(99, 102, 241, 0.16)',
    '--shadow-sm': '0 1px 2px rgba(0, 0, 0, 0.35)',
    '--shadow-node': '0 6px 20px -8px rgba(0, 0, 0, 0.4)',
    '--shadow-overlay': '0 18px 50px -12px rgba(0, 0, 0, 0.6)',
    '--grid': '#1a1e29',
    '--scrim': 'rgba(5, 7, 12, 0.62)',
    '--minimap-mask': 'rgba(10, 12, 17, 0.6)',
  },
  light: {
    '--bg-app': '#eef0f5',
    '--bg-canvas': '#f7f8fb',
    '--bg-panel': '#ffffff',
    '--bg-elev': '#ffffff',
    '--bg-hover': '#f1f3f8',
    '--bg-field': '#f5f6fa',
    '--border': '#e5e8ef',
    '--border-strong': '#d3d8e2',
    '--text': '#171a22',
    '--text-dim': '#5d6675',
    '--text-faint': '#9aa2b1',
    '--accent': '#6366f1',
    '--accent-text': '#ffffff',
    '--accent-soft': 'rgba(99, 102, 241, 0.12)',
    '--shadow-sm': '0 1px 2px rgba(20, 25, 50, 0.08)',
    '--shadow-node': '0 6px 20px -10px rgba(20, 25, 50, 0.18)',
    '--shadow-overlay': '0 18px 50px -16px rgba(20, 25, 50, 0.22)',
    '--grid': '#dde1ea',
    '--scrim': 'rgba(20, 25, 45, 0.4)',
    '--minimap-mask': 'rgba(225, 228, 236, 0.6)',
  },
};

// Status colors stay the same in both themes. Available as a JS map for inline
// logic and emitted as CSS vars by useTheme.
export const STATUS = {
  idle: { color: 'var(--text-faint)', label: 'Idle' },
  ready: { color: '#2f9c78', label: 'Ready' },
  error: { color: '#d9544c', label: 'Needs input' },
  running: { color: 'var(--accent)', label: 'Running' },
};

export const STATUS_VARS = {
  '--status-ready': '#2f9c78',
  '--status-error': '#d9544c',
  '--status-warn': '#c08a52',
};

// Node accent palette, referenced by `accent` in the registry. Spread around the
// hue wheel so node types stay distinguishable, at one muted saturation so the
// canvas reads as a single family.
export const ACCENTS = {
  emerald: '#2f9c78',
  violet: '#7d6ad6',
  blue: '#4a82c0',
  amber: '#c08a52',
  teal: '#2f9c9c',
  rose: '#c0607f',
  lime: '#8a9a3e',
  orchid: '#a566c4',
  sky: '#3f93b8',
};

/** Standard node width; content-sized nodes (Text) measure up from this. */
export const NODE_WIDTH = 268;
