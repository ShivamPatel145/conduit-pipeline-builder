// Left sidebar listing every node type (grouped as in the registry), each item
// draggable onto the canvas. Search filters by label, description, group and
// keywords. Items come from the registry, so a new node type shows up here on
// its own.

import { useMemo, useState } from 'react';
import { getLibraryGroups, getNodeAccent } from '../nodes/registry';
import { Icon } from '../nodes/icons';
import { useMediaQuery } from '../hooks/useMediaQuery';

// Drag payload — the canvas reads this on drop to know which node to create.
export const DRAG_MIME = 'application/conduit-node';

function LibraryItem({ def }) {
  const accent = getNodeAccent(def.type);
  const onDragStart = (e) => {
    e.dataTransfer.setData(DRAG_MIME, def.type);
    e.dataTransfer.effectAllowed = 'move';
  };
  return (
    <div
      draggable
      onDragStart={onDragStart}
      className="cdt-lib-item"
      title={`Drag to add a ${def.label} node`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 9px',
        borderRadius: 10,
        border: '1px solid var(--border)',
        background: 'var(--bg-elev)',
        cursor: 'grab',
        userSelect: 'none',
        transition: 'border-color 0.15s, background 0.15s, transform 0.08s',
      }}
    >
      <div
        style={{
          width: 30,
          height: 30,
          flex: '0 0 auto',
          borderRadius: 8,
          background: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={def.icon} size={16} color="#fff" />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2 }}>
          {def.label}
        </div>
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-faint)',
            lineHeight: 1.25,
            marginTop: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {def.description}
        </div>
      </div>
      <Icon name="grip" size={14} color="var(--text-faint)" />
    </div>
  );
}

export default function NodeLibrary() {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => getLibraryGroups(), []);

  // Responsive width: full on wide screens, progressively tighter as space runs
  // out so the canvas keeps as much room as possible.
  const tight = useMediaQuery('(max-width: 820px)');
  const compact = useMediaQuery('(max-width: 1100px)');
  const width = tight ? 208 : compact ? 230 : 264;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((d) =>
          [d.label, d.description, d.group, ...(d.keywords || [])]
            .join(' ')
            .toLowerCase()
            .includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  return (
    <aside
      style={{
        width,
        flex: `0 0 ${width}px`,
        height: '100%',
        background: 'var(--bg-panel)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s ease, flex-basis 0.2s ease',
      }}
    >
      <div style={{ padding: '14px 14px 10px' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: 'var(--text-faint)',
            marginBottom: 10,
          }}
        >
          Node library
        </div>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <Icon name="search" size={14} color="var(--text-faint)" />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search nodes…"
            aria-label="Search nodes"
            className="cdt-input"
            style={{
              width: '100%',
              height: 36,
              padding: '0 11px 0 32px',
              background: 'var(--bg-field)',
              border: '1px solid var(--border)',
              borderRadius: 9,
              color: 'var(--text)',
              fontSize: 13,
              fontFamily: 'var(--font-sans)',
              outline: 'none',
            }}
          />
        </div>
      </div>

      <div className="cdt-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 14px 14px' }}>
        {filtered.length === 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--text-faint)', padding: '18px 4px', textAlign: 'center' }}>
            No nodes match “{query}”.
          </div>
        )}
        {filtered.map((group) => (
          <div key={group.name} style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
                color: 'var(--text-faint)',
                margin: '4px 2px 8px',
              }}
            >
              {group.name}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {group.items.map((def) => (
                <LibraryItem key={def.type} def={def} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          padding: '11px 14px',
          borderTop: '1px solid var(--border)',
          fontSize: 11,
          color: 'var(--text-faint)',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
        }}
      >
        <Icon name="drag" size={13} color="var(--text-faint)" />
        Drag a node onto the canvas
      </div>
    </aside>
  );
}
