// Shown on an empty canvas: explains the drag gesture and offers a one-click start.

import { Icon } from '../nodes/icons';

export default function EmptyState({ onAddStarter }) {
  return (
    <div
      className="cdt-fade"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        pointerEvents: 'none',
        textAlign: 'center',
        padding: 24,
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--accent-soft)',
          border: '1px solid var(--border)',
        }}
      >
        <Icon name="layers" size={28} color="var(--accent)" />
      </div>
      <div>
        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>
          Build your first pipeline
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4, maxWidth: 320 }}>
          Drag a node from the library onto the canvas, then connect nodes to
          shape the flow of data.
        </div>
      </div>
      <button
        onClick={onAddStarter}
        className="cdt-btn"
        style={{
          pointerEvents: 'auto',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          height: 38,
          padding: '0 16px',
          borderRadius: 10,
          border: '1px solid transparent',
          background: 'var(--accent)',
          color: '#fff',
          fontWeight: 700,
          fontSize: 13,
          cursor: 'pointer',
          boxShadow: 'var(--shadow-sm)',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <Icon name="plus" size={15} color="#fff" />
        Add an input node
      </button>
    </div>
  );
}
