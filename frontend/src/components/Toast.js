// A single bottom-center notification for lightweight feedback (exported,
// imported, errors). Auto-dismisses, and re-arms its timer when a new toast
// arrives (keyed by toast.key).

import { useEffect } from 'react';
import { Icon } from '../nodes/icons';

const TONE = {
  info: { color: 'var(--accent)', icon: 'check' },
  error: { color: 'var(--status-error)', icon: 'warning' },
};

const DISMISS_MS = 3200;

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onDismiss, DISMISS_MS);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;
  const tone = TONE[toast.tone] || TONE.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="cdt-toast-in"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 26,
        marginInline: 'auto',
        width: 'max-content',
        zIndex: 120,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        maxWidth: 'min(92vw, 460px)',
        padding: '11px 15px',
        borderRadius: 11,
        background: 'var(--bg-elev)',
        border: '1px solid var(--border-strong)',
        boxShadow: 'var(--shadow-overlay)',
        color: 'var(--text)',
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      <span
        style={{
          width: 20,
          height: 20,
          flex: '0 0 auto',
          borderRadius: '50%',
          background: `${tone.color}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={tone.icon} size={12} color={tone.color} />
      </span>
      {toast.message}
    </div>
  );
}
