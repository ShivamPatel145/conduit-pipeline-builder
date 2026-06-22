// Header: brand, editable workflow name, autosave indicator, theme toggle, file
// actions and the Run button. The actual run is delegated to the parent (App).

import { useRef, useState } from 'react';
import { useTheme } from '../theme/useTheme';
import { Icon } from '../nodes/icons';
import { Button, IconButton, Badge } from './ui';
import { useMediaQuery } from '../hooks/useMediaQuery';

export default function TopBar({
  workflowName,
  onWorkflowNameChange,
  onRun,
  running,
  nodeCount,
  saveState = 'saved',
  onExport,
  onImport,
  onClear,
}) {
  const { theme, toggleTheme } = useTheme();
  const [editing, setEditing] = useState(false);
  const fileRef = useRef(null);

  const hasNodes = nodeCount > 0;
  const saving = saveState === 'saving';

  // Progressively shed secondary chrome as the header runs out of room.
  const compact = useMediaQuery('(max-width: 900px)');
  const narrow = useMediaQuery('(max-width: 620px)');

  return (
    <header
      style={{
        height: 56,
        flex: '0 0 56px',
        display: 'flex',
        alignItems: 'center',
        gap: compact ? 9 : 14,
        padding: compact ? '0 10px' : '0 16px',
        background: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border)',
        zIndex: 5,
      }}
    >
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            background: 'linear-gradient(135deg, var(--accent), #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="conduit" size={17} color="#fff" />
        </div>
        {!narrow && <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: -0.2 }}>Conduit</span>}
      </div>

      {!narrow && <div style={{ width: 1, height: 24, background: 'var(--border)' }} />}

      {/* Editable workflow name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
        {editing ? (
          <input
            autoFocus
            value={workflowName}
            onChange={(e) => onWorkflowNameChange(e.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
            }}
            aria-label="Workflow name"
            className="cdt-input"
            style={{
              height: 32,
              padding: '0 10px',
              background: 'var(--bg-field)',
              border: '1px solid var(--accent)',
              borderRadius: 8,
              color: 'var(--text)',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'var(--font-sans)',
              outline: 'none',
              minWidth: 180,
            }}
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            title="Rename workflow"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              height: 32,
              padding: '0 8px',
              borderRadius: 8,
              border: '1px solid transparent',
              background: 'transparent',
              color: 'var(--text)',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'text',
              fontFamily: 'var(--font-sans)',
              maxWidth: 280,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {workflowName || 'Untitled pipeline'}
          </button>
        )}
        {!compact && <Badge tone="neutral">Draft</Badge>}
      </div>

      <div style={{ flex: 1 }} />

      {/* Autosave hint — reflects the real persistence state */}
      <div
        title={saving ? 'Saving…' : 'All changes autosaved'}
        style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--text-faint)' }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: saving ? '#d9a441' : 'var(--status-ready)',
          }}
        />
        {!compact && (saving ? 'Saving…' : 'Autosaved')}
      </div>

      {/* Pipeline file actions */}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // allow re-importing the same file
          if (file) onImport?.(file);
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <IconButton icon="upload" label="Import pipeline (JSON)" onClick={() => fileRef.current?.click()} />
        <IconButton icon="download" label="Export pipeline (JSON)" onClick={onExport} disabled={!hasNodes} />
        <IconButton icon="file" label="New (clear canvas)" onClick={onClear} disabled={!hasNodes} />
      </div>

      <div style={{ width: 1, height: 24, background: 'var(--border)' }} />

      <IconButton
        icon={theme === 'dark' ? 'sun' : 'moon'}
        label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        onClick={toggleTheme}
      />

      <Button
        variant="primary"
        icon="play"
        onClick={onRun}
        disabled={running || nodeCount === 0}
        title={nodeCount === 0 ? 'Add nodes to run' : 'Run and validate the pipeline'}
      >
        {narrow ? 'Run' : running ? 'Running…' : 'Run pipeline'}
      </Button>
    </header>
  );
}
