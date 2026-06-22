// Custom zoom controls (bottom-left) replacing ReactFlow's defaults, so they
// match the app's styling and show a live zoom percentage.

import { useStore as useRFStore, useReactFlow } from 'reactflow';
import { Icon } from '../nodes/icons';

function CtrlButton({ icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="cdt-icon-btn"
      style={{
        width: 30,
        height: 30,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: 'none',
        color: 'var(--text-dim)',
        cursor: 'pointer',
        borderRadius: 7,
      }}
    >
      <Icon name={icon} size={15} />
    </button>
  );
}

export default function CanvasControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const zoom = useRFStore((s) => s.transform[2]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 14,
        bottom: 14,
        zIndex: 5,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        padding: 4,
        background: 'var(--bg-panel)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        boxShadow: 'var(--shadow-node)',
      }}
    >
      <CtrlButton icon="minus" label="Zoom out" onClick={() => zoomOut()} />
      <div
        style={{
          minWidth: 46,
          textAlign: 'center',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-dim)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {Math.round(zoom * 100)}%
      </div>
      <CtrlButton icon="plus" label="Zoom in" onClick={() => zoomIn()} />
      <div style={{ width: 1, height: 18, background: 'var(--border)', margin: '0 2px' }} />
      <CtrlButton icon="fit" label="Fit view" onClick={() => fitView({ padding: 0.3, duration: 300 })} />
    </div>
  );
}
