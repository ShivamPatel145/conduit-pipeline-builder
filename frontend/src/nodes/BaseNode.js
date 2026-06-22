// The single node component ReactFlow uses for every type. Header, fields and
// handles all come from the registry definition, so a new node type never has to
// touch this file. A side with one unnamed handle renders as a single centered
// dot instead of a labeled row, which keeps simple nodes uncluttered.

import { memo, useMemo } from 'react';
import { Handle, Position } from 'reactflow';
import { getNodeDefinition, getNodeAccent, getNodeHandles } from './registry';
import { Field } from './fields/Field';
import { Icon } from './icons';
import { useStore } from '../store/useStore';
import { getNodeStatus } from '../lib/validate';
import { STATUS, NODE_WIDTH } from '../theme/tokens';
import { measureLongestLine } from '../lib/measure';
import { qualifyHandle } from '../lib/handles';
import { useFontsReady } from '../hooks/useFontsReady';

const BODY_PAD = 12;
const HANDLE_EDGE_OFFSET = -(BODY_PAD + 7); // place a body-row handle on the node's outer border

// Sides with one anonymous handle render a single centered edge dot; everything
// else renders labeled port rows. Dynamic nodes (Text variables) always label.
function shouldLabel(handles, isDynamic) {
  return handles.length > 1 || (isDynamic && handles.length >= 1);
}

// Content-driven width for nodes that opt into `sizing.autosizeFrom` (the Text
// node grows with its longest line); every other node is the standard width.
function nodeWidth(def, data) {
  const sizing = def?.sizing;
  if (!sizing?.autosizeFrom) return NODE_WIDTH;
  const text = data?.[sizing.autosizeFrom] || '';
  const font = sizing.mono ? "12px 'JetBrains Mono', monospace" : "12.5px 'Plus Jakarta Sans', sans-serif";
  const measured = measureLongestLine(text, font) + BODY_PAD * 2 + 18;
  return Math.round(Math.max(sizing.minWidth ?? NODE_WIDTH, Math.min(sizing.maxWidth ?? 440, measured)));
}

function BaseNodeComponent({ id, type, data, selected }) {
  const def = getNodeDefinition(type);
  const accent = getNodeAccent(type);

  // Subscribe narrowly: only re-render this node when the data it needs changes.
  const updateNodeField = useStore((s) => s.updateNodeField);
  const edges = useStore((s) => s.edges);
  const running = useStore((s) => s.running);

  const { targets, sources } = useMemo(() => getNodeHandles(type, data), [type, data]);
  const status = getNodeStatus({ id, type, data }, edges, running);
  const statusColor = STATUS[status]?.color ?? STATUS.idle.color;

  // Re-render once the web font loads so the width re-measures with real metrics
  // (the fallback face is narrower and would clip text). Measuring is cheap and
  // short-circuits for fixed-width nodes, so no need to memoize it.
  useFontsReady();
  const width = nodeWidth(def, data);

  if (!def) return null;

  const isDynamic = typeof def.deriveHandles === 'function';
  const labelTargets = shouldLabel(targets, isDynamic);
  const labelSources = shouldLabel(sources, false);

  // Fields shown on the node (inspector-only fields are excluded here).
  const nodeFields = (def.fields || []).filter((f) => !f.inspectorOnly && f.type !== 'variables');

  const set = (field, value) => updateNodeField(id, field, value);

  const portRow = (h, side) => {
    const handleId = qualifyHandle(id, h.id);
    const isLeft = side === 'target';
    return (
      <div
        key={`${side}-${h.id}`}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isLeft ? 'flex-start' : 'flex-end',
          gap: 8,
          minHeight: 20,
        }}
      >
        {!isLeft && <span style={portLabelStyle}>{h.label}</span>}
        <Handle
          type={isLeft ? 'target' : 'source'}
          position={isLeft ? Position.Left : Position.Right}
          id={handleId}
          className="cdt-handle"
          style={{
            ...handleStyle(accent),
            top: '50%',
            transform: 'translateY(-50%)',
            [isLeft ? 'left' : 'right']: HANDLE_EDGE_OFFSET,
          }}
        />
        {isLeft && <span style={portLabelStyle}>{h.label}</span>}
      </div>
    );
  };

  const centeredHandle = (h, side) => {
    const handleId = qualifyHandle(id, h.id);
    const isLeft = side === 'target';
    return (
      <Handle
        key={`${side}-${h.id}`}
        type={isLeft ? 'target' : 'source'}
        position={isLeft ? Position.Left : Position.Right}
        id={handleId}
        className="cdt-handle"
        style={{ ...handleStyle(accent), top: '50%', transform: 'translateY(-50%)', [isLeft ? 'left' : 'right']: -7 }}
      />
    );
  };

  return (
    <div
      data-node-type={type}
      style={{
        width,
        background: 'var(--bg-elev)',
        border: `1px solid ${selected ? accent : 'var(--border-strong)'}`,
        borderRadius: 14,
        boxShadow: selected ? `0 0 0 1.5px ${accent}, var(--shadow-node)` : 'var(--shadow-node)',
        transition: 'box-shadow 0.15s, border-color 0.15s',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          padding: '10px 12px',
          borderBottom: '1px solid var(--border)',
          borderRadius: '14px 14px 0 0',
          background: `linear-gradient(180deg, ${accent}1a, transparent)`,
        }}
      >
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: 7,
            background: accent,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: '0 0 auto',
          }}
        >
          <Icon name={def.icon} size={15} color="#fff" />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.1 }}>{def.label}</div>
          <div
            style={{
              fontSize: 10.5,
              color: 'var(--text-faint)',
              fontFamily: 'var(--font-mono)',
              marginTop: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {id}
          </div>
        </div>
        <span
          title={STATUS[status]?.label}
          aria-label={`Status: ${STATUS[status]?.label}`}
          style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            background: statusColor,
            flex: '0 0 auto',
            animation: status === 'running' ? 'cdt-pulse 1s infinite' : 'none',
            boxShadow:
              status === 'ready'
                ? '0 0 0 3px rgba(47,156,120,0.13)'
                : status === 'error'
                ? '0 0 0 3px rgba(217,84,76,0.13)'
                : 'none',
          }}
        />
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: BODY_PAD }}>
        {labelTargets && targets.map((h) => portRow(h, 'target'))}

        {nodeFields.map((field) => (
          <Field
            key={field.name}
            field={field}
            value={data?.[field.name]}
            onChange={set}
            variant="node"
            accent={accent}
          />
        ))}

        {labelSources && sources.map((h) => portRow(h, 'source'))}
      </div>

      {/* Single, unlabeled edge handles */}
      {!labelTargets && targets.map((h) => centeredHandle(h, 'target'))}
      {!labelSources && sources.map((h) => centeredHandle(h, 'source'))}
    </div>
  );
}

const portLabelStyle = {
  fontSize: 9.5,
  fontWeight: 600,
  color: 'var(--text-faint)',
  fontFamily: 'var(--font-mono)',
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
};

function handleStyle(accent) {
  return {
    width: 14,
    height: 14,
    borderRadius: '50%',
    background: 'var(--bg-panel)',
    border: `2.5px solid ${accent}`,
    cursor: 'crosshair',
  };
}

export const BaseNode = memo(BaseNodeComponent);
export default BaseNode;
