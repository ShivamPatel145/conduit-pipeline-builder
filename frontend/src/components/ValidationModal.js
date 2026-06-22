// Result modal shown after a run. Headline plus a stat grid for the backend's
// num_nodes / num_edges / is_dag, with the local validation checks listed below.
// If the backend was unreachable it shows the local analysis and says so.

import { useEffect, useRef } from 'react';
import { Icon } from '../nodes/icons';
import { Button } from './ui';

// Focusable elements, used for initial focus and the Tab focus trap.
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Stat({ label, value, color }) {
  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        padding: '12px 14px',
        borderRadius: 11,
        background: 'var(--bg-field)',
        border: '1px solid var(--border)',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 24, fontWeight: 800, color: color || 'var(--text)', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 6, fontWeight: 600, letterSpacing: 0.3 }}>
        {label}
      </div>
    </div>
  );
}

function CheckRow({ ok, warn, text }) {
  const color = ok ? 'var(--status-ready)' : warn ? '#d9a441' : 'var(--status-error)';
  const icon = ok ? 'check' : 'warning';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 0' }}>
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: `${color}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: '0 0 auto',
        }}
      >
        <Icon name={icon} size={11} color={color} />
      </span>
      <span style={{ fontSize: 12.5, color: 'var(--text-dim)' }}>{text}</span>
    </div>
  );
}

export default function ValidationModal({ result, onClose, onRunAgain }) {
  const dialogRef = useRef(null);

  // Accessible dialog focus handling: move focus in on open, trap Tab/Shift+Tab
  // inside, close on Escape, and restore focus to the opener on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;

    // Initial focus: the first focusable control inside the dialog, falling
    // back to the dialog container itself.
    const focusables = dialog ? dialog.querySelectorAll(FOCUSABLE) : [];
    if (focusables.length) {
      focusables[0].focus();
    } else if (dialog) {
      dialog.focus();
    }

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialog) return;

      // Trap focus within the dialog.
      const items = dialog.querySelectorAll(FOCUSABLE);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!dialog.contains(active)) {
        // Focus escaped the dialog (e.g. via browser chrome) — pull it back.
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // Restore focus to the element that opened the modal, if still present.
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [onClose]);

  if (!result) return null;

  const { num_nodes, num_edges, is_dag, checks = [], offline, ok } = result;
  const success = is_dag && ok !== false;
  const accent = success ? 'var(--status-ready)' : 'var(--status-error)';

  return (
    <div
      onClick={onClose}
      className="cdt-fade"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(6, 8, 13, 0.62)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pipeline validation result"
        tabIndex={-1}
        className="cdt-modal-in"
        style={{
          width: 460,
          maxWidth: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-panel)',
          border: '1px solid var(--border-strong)',
          borderRadius: 18,
          boxShadow: 'var(--shadow-overlay)',
          padding: 24,
        }}
      >
        {/* Headline */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginBottom: 20 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 13,
              background: `${accent}1f`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: '0 0 auto',
            }}
          >
            <Icon name={success ? 'check' : 'warning'} size={22} color={accent} />
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>
              {success ? 'Pipeline is valid' : 'Pipeline needs attention'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 2 }}>
              {is_dag
                ? 'Your nodes form a valid directed acyclic graph.'
                : 'A cycle was detected — data can’t flow through a loop.'}
            </div>
          </div>
        </div>

        {/* Required figures: num_nodes, num_edges, is_dag */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <Stat label="Nodes" value={num_nodes} />
          <Stat label="Edges" value={num_edges} />
          <Stat
            label="Acyclic (DAG)"
            value={is_dag ? 'Yes' : 'No'}
            color={is_dag ? 'var(--status-ready)' : 'var(--status-error)'}
          />
        </div>

        {/* Detailed checks */}
        {checks.length > 0 && (
          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 14,
              marginBottom: 18,
            }}
          >
            {checks.map((c, i) => (
              <CheckRow key={i} ok={c.ok} warn={c.warn} text={c.text} />
            ))}
          </div>
        )}

        {offline && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 11px',
              borderRadius: 9,
              background: 'var(--bg-field)',
              border: '1px solid var(--border)',
              fontSize: 12,
              color: 'var(--text-dim)',
              marginBottom: 18,
            }}
          >
            <Icon name="warning" size={13} color="#d9a441" />
            Backend unreachable — showing local analysis. Start the API with{' '}
            <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>uvicorn main:app --reload</code>.
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 9, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" icon="play" onClick={onRunAgain}>
            Run again
          </Button>
        </div>
      </div>
    </div>
  );
}
