// Right-hand drawer for the selected node. Renders the same registry fields as
// the node body but at inspector density, including inspector-only fields (like
// the detected-variables readout), plus a connection summary and a delete action.

import { useMemo } from 'react';
import { useStore } from '../store/useStore';
import { getNodeDefinition, getNodeAccent } from '../nodes/registry';
import { getNodeStatus } from '../lib/validate';
import { stripNodeId } from '../lib/handles';
import { STATUS } from '../theme/tokens';
import { Icon } from '../nodes/icons';
import { Field } from '../nodes/fields/Field';
import { IconButton } from './ui';
import { useMediaQuery } from '../hooks/useMediaQuery';

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          color: 'var(--text-faint)',
          marginBottom: 9,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

function ConnectionRow({ label, peerLabel, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 9px',
        borderRadius: 8,
        background: 'var(--bg-field)',
        border: '1px solid var(--border)',
        fontSize: 12,
      }}
    >
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, flex: '0 0 auto' }} />
      <span style={{ color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{label}</span>
      <span style={{ color: 'var(--text-faint)' }}>→</span>
      <span style={{ color: 'var(--text)', fontFamily: 'var(--font-mono)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {peerLabel}
      </span>
    </div>
  );
}

export default function Inspector() {
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const running = useStore((s) => s.running);
  const updateNodeField = useStore((s) => s.updateNodeField);
  const deleteNode = useStore((s) => s.deleteNode);
  const clearSelection = useStore((s) => s.clearSelection);

  const node = useMemo(() => nodes.find((n) => n.id === selectedNodeId) || null, [nodes, selectedNodeId]);
  const open = Boolean(node);

  // Narrow the drawer on smaller screens so it doesn't crowd the canvas.
  const compact = useMediaQuery('(max-width: 1100px)');
  const panelWidth = compact ? 286 : 320;

  const def = node ? getNodeDefinition(node.type) : null;
  const accent = node ? getNodeAccent(node.type) : 'var(--accent)';
  const status = node ? getNodeStatus(node, edges, running) : 'idle';
  const statusMeta = STATUS[status] || STATUS.idle;

  // Connection summary for this node.
  const { incoming, outgoing } = useMemo(() => {
    if (!node) return { incoming: [], outgoing: [] };
    const labelFor = (id) => nodes.find((n) => n.id === id)?.id || id;
    return {
      incoming: edges
        .filter((e) => e.target === node.id)
        .map((e) => ({ label: stripNodeId(e.targetHandle, node.id) || 'in', peer: labelFor(e.source) })),
      outgoing: edges
        .filter((e) => e.source === node.id)
        .map((e) => ({ label: stripNodeId(e.sourceHandle, node.id) || 'out', peer: labelFor(e.target) })),
    };
  }, [node, edges, nodes]);

  // The inspector shows every declared field (including inspector-only ones).
  const inspectorFields = def?.fields || [];

  return (
    <aside
      aria-hidden={!open}
      style={{
        width: open ? panelWidth : 0,
        flex: `0 0 ${open ? panelWidth : 0}px`,
        height: '100%',
        background: 'var(--bg-panel)',
        borderLeft: open ? '1px solid var(--border)' : 'none',
        overflow: 'hidden',
        transition: 'width 0.26s cubic-bezier(0.4, 0, 0.2, 1), flex-basis 0.26s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {node && def && (
        <div style={{ width: panelWidth, height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '13px 14px',
              borderBottom: '1px solid var(--border)',
              background: `linear-gradient(180deg, ${accent}14, transparent)`,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: '0 0 auto',
              }}
            >
              <Icon name={def.icon} size={16} color="#fff" />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.1 }}>{def.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)', marginTop: 1 }}>
                {node.id}
              </div>
            </div>
            <IconButton icon="close" label="Close inspector" size={30} onClick={clearSelection} />
          </div>

          <div className="cdt-scroll" style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
            {/* Status */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                height: 26,
                padding: '0 11px',
                borderRadius: 8,
                border: `1px solid ${statusMeta.color}`,
                color: statusMeta.color,
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 18,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusMeta.color }} />
              {statusMeta.label}
            </div>

            {/* Configuration */}
            <Section title="Configuration">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {inspectorFields.map((field) => (
                  <Field
                    key={field.name}
                    field={field}
                    value={field.source ? node.data?.[field.source] : node.data?.[field.name]}
                    // Field calls onChange(fieldName, value) — match that signature so
                    // the edited value (not the field's name) is what gets written.
                    onChange={(name, v) => updateNodeField(node.id, name, v)}
                    variant="inspector"
                    accent={accent}
                  />
                ))}
              </div>
            </Section>

            {/* Connections */}
            <Section title={`Connections (${incoming.length + outgoing.length})`}>
              {incoming.length === 0 && outgoing.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>No connections yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {incoming.map((c, i) => (
                    <ConnectionRow key={`in-${i}`} label={c.label} peerLabel={c.peer} color={accent} />
                  ))}
                  {outgoing.map((c, i) => (
                    <ConnectionRow key={`out-${i}`} label={c.label} peerLabel={c.peer} color={accent} />
                  ))}
                </div>
              )}
            </Section>
          </div>

          {/* Footer actions */}
          <div style={{ padding: 14, borderTop: '1px solid var(--border)' }}>
            <button
              onClick={() => deleteNode(node.id)}
              className="cdt-btn"
              style={{
                width: '100%',
                height: 38,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                borderRadius: 10,
                border: '1px solid var(--status-error)',
                background: 'transparent',
                color: 'var(--status-error)',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <Icon name="trash" size={15} color="var(--status-error)" />
              Delete node
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
