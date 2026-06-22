// Renders one field from a node definition's `fields` schema. Handling every
// control type here keeps the definitions declarative (they say what to collect,
// not how to render it). The "node" variant is compact for the canvas, the
// "inspector" variant is roomier for the drawer. Every control gets ReactFlow's
// `nodrag` class so editing a field doesn't start a node drag.

import { useId } from 'react';
import { AutoTextArea } from './AutoTextArea';
import { Select } from './Select';
import { parseVariables } from '../../lib/variables';

const isNode = (variant) => variant === 'node';

function fieldStyles(variant) {
  const compact = isNode(variant);
  return {
    label: {
      display: 'block',
      fontSize: compact ? 10 : 10.5,
      fontWeight: 700,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      color: 'var(--text-faint)',
      marginBottom: compact ? 4 : 6,
    },
    control: {
      width: '100%',
      height: compact ? 30 : 38,
      padding: compact ? '0 9px' : '0 11px',
      background: 'var(--bg-field)',
      border: '1px solid var(--border)',
      borderRadius: compact ? 7 : 9,
      color: 'var(--text)',
      fontSize: compact ? 12.5 : 13.5,
      outline: 'none',
      transition: 'border-color 0.14s, box-shadow 0.14s',
    },
    group: { display: 'flex', flexDirection: 'column' },
  };
}

export function Field({ field, value, onChange, variant = 'node', accent }) {
  const s = fieldStyles(variant);
  const id = useId();
  const labelId = `${id}-label`;

  const set = (v) => onChange(field.name, v);

  let control = null;

  switch (field.type) {
    case 'text':
      control = (
        <input
          className="nodrag cdt-input"
          type="text"
          value={value ?? ''}
          placeholder={field.placeholder}
          spellCheck={false}
          aria-labelledby={labelId}
          onChange={(e) => set(e.target.value)}
          style={{ ...s.control, fontFamily: field.mono ? 'var(--font-mono)' : 'inherit', fontSize: field.mono ? (isNode(variant) ? 12 : 13) : s.control.fontSize }}
        />
      );
      break;

    case 'number':
      control = (
        <input
          className="nodrag cdt-input"
          type="number"
          value={value ?? field.default ?? ''}
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          aria-labelledby={labelId}
          // Clearing stores `undefined` (not ''), so `value ?? field.default`
          // restores the default and a non-numeric '' is never persisted/sent.
          onChange={(e) => set(e.target.value === '' ? undefined : Number(e.target.value))}
          style={{ ...s.control, fontFamily: 'var(--font-mono)' }}
        />
      );
      break;

    case 'textarea':
      control = (
        <AutoTextArea
          className="nodrag cdt-input"
          value={value ?? ''}
          placeholder={field.placeholder}
          spellCheck={false}
          minRows={field.rows ?? (isNode(variant) ? 2 : 4)}
          maxHeight={isNode(variant) ? 180 : 320}
          aria-labelledby={labelId}
          onChange={(e) => set(e.target.value)}
          style={{
            ...s.control,
            height: 'auto',
            minHeight: isNode(variant) ? 56 : 96,
            padding: isNode(variant) ? '7px 9px' : '10px 11px',
            lineHeight: 1.5,
            fontFamily: field.mono ? 'var(--font-mono)' : 'inherit',
            fontSize: field.mono ? (isNode(variant) ? 12 : 13) : s.control.fontSize,
          }}
        />
      );
      break;

    case 'select':
      control = (
        <Select
          value={value}
          options={field.options || []}
          onChange={set}
          controlStyle={s.control}
          compact={isNode(variant)}
          accent={accent}
          labelledBy={labelId}
        />
      );
      break;

    case 'slider': {
      const v = value ?? field.default ?? field.min ?? 0;
      const pct = ((v - (field.min ?? 0)) / ((field.max ?? 1) - (field.min ?? 0))) * 100;
      control = (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
            <span style={{ fontSize: isNode(variant) ? 11 : 12, color: 'var(--text-dim)' }}>{field.label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: isNode(variant) ? 11.5 : 12.5, color: 'var(--text)' }}>
              {formatSlider(v, field.step)}
            </span>
          </div>
          <input
            className="nodrag cdt-range"
            type="range"
            min={field.min ?? 0}
            max={field.max ?? 1}
            step={field.step ?? 0.1}
            value={v}
            aria-label={field.label}
            onChange={(e) => set(Number(e.target.value))}
            style={{
              width: '100%',
              accentColor: accent || 'var(--accent)',
              // progress fill for browsers that don't honor accent-color on the track
              background: `linear-gradient(to right, ${accent || 'var(--accent)'} ${pct}%, var(--bg-field) ${pct}%)`,
            }}
          />
        </div>
      );
      // The slider renders its own inline label row, so skip the outer label.
      return <div style={{ ...s.group }}>{control}</div>;
    }

    case 'toggle': {
      const on = !!value;
      control = (
        <button
          type="button"
          className="nodrag"
          role="switch"
          aria-checked={on}
          aria-labelledby={labelId}
          onClick={() => set(!on)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: 'var(--text)',
            fontSize: isNode(variant) ? 12.5 : 13.5,
          }}
        >
          <span
            style={{
              width: 36,
              height: 20,
              borderRadius: 999,
              background: on ? accent || 'var(--accent)' : 'var(--border-strong)',
              position: 'relative',
              transition: 'background 0.16s',
              flex: '0 0 auto',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 2,
                left: on ? 18 : 2,
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: '#fff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                transition: 'left 0.16s',
              }}
            />
          </span>
          <span style={{ color: 'var(--text-dim)' }}>{field.label}</span>
        </button>
      );
      return <div style={{ ...s.group }}>{control}</div>;
    }

    case 'variables': {
      // Read-only readout of variables detected in a sibling field's value.
      const vars = parseVariables(value);
      return (
        <div style={s.group}>
          <label id={labelId} style={s.label}>
            {field.label}
          </label>
          {vars.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {vars.map((name) => (
                <span
                  key={name}
                  style={{
                    fontSize: 12,
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    padding: '4px 9px',
                    borderRadius: 7,
                    background: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>
              No variables yet — use <code style={{ fontFamily: 'var(--font-mono)' }}>{'{{ name }}'}</code> to add an input
            </div>
          )}
        </div>
      );
    }

    case 'note':
      return (
        <div style={{ fontSize: isNode(variant) ? 11.5 : 12.5, color: 'var(--text-dim)', lineHeight: 1.5 }}>
          {field.text}
        </div>
      );

    default:
      return null;
  }

  return (
    <div style={s.group}>
      <label id={labelId} style={s.label}>
        {field.label}
      </label>
      {control}
    </div>
  );
}

function formatSlider(v, step) {
  if (step && step < 1) {
    const decimals = String(step).split('.')[1]?.length ?? 1;
    return Number(v).toFixed(decimals);
  }
  return String(v);
}
