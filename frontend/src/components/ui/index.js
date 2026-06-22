// Shared presentational atoms (Button, IconButton, Badge, StatusDot) used across
// the chrome. Styled from theme CSS variables so they follow theme changes.

import { forwardRef } from 'react';
import { Icon } from '../../nodes/icons';

const VARIANT_STYLE = {
  primary: {
    background: 'var(--accent)',
    color: '#fff',
    border: '1px solid transparent',
    boxShadow: 'var(--shadow-sm)',
  },
  secondary: {
    background: 'var(--bg-elev)',
    color: 'var(--text)',
    border: '1px solid var(--border-strong)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text-dim)',
    border: '1px solid transparent',
  },
  danger: {
    background: 'transparent',
    color: 'var(--status-error)',
    border: '1px solid var(--status-error)',
  },
};

export const Button = forwardRef(function Button(
  { variant = 'secondary', icon, iconRight, children, disabled, style, className = '', ...rest },
  ref
) {
  const base = VARIANT_STYLE[variant] || VARIANT_STYLE.secondary;
  return (
    <button
      ref={ref}
      disabled={disabled}
      className={`cdt-btn ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        height: 38,
        padding: '0 16px',
        borderRadius: 10,
        fontFamily: 'var(--font-sans)',
        fontWeight: 700,
        fontSize: 13,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        whiteSpace: 'nowrap',
        transition: 'transform 0.12s, box-shadow 0.15s, background 0.15s, border-color 0.15s',
        ...base,
        ...style,
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
      {iconRight && <Icon name={iconRight} size={15} />}
    </button>
  );
});

export const IconButton = forwardRef(function IconButton(
  { icon, label, size = 34, active, danger, disabled, style, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      disabled={disabled}
      className="cdt-icon-btn"
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 9,
        border: '1px solid var(--border)',
        background: active ? 'var(--accent-soft)' : 'var(--bg-elev)',
        color: danger ? 'var(--status-error)' : active ? 'var(--accent)' : 'var(--text-dim)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'background 0.15s, color 0.15s, border-color 0.15s',
        ...style,
      }}
      {...rest}
    >
      <Icon name={icon} size={16} />
    </button>
  );
});

export function Badge({ children, tone = 'neutral', dot, style }) {
  const tones = {
    neutral: { color: 'var(--text-dim)', border: 'var(--border-strong)', bg: 'var(--bg-elev)' },
    accent: { color: 'var(--accent)', border: 'var(--accent)', bg: 'var(--accent-soft)' },
    success: { color: 'var(--status-ready)', border: 'var(--status-ready)', bg: 'transparent' },
    error: { color: 'var(--status-error)', border: 'var(--status-error)', bg: 'transparent' },
  };
  const t = tones[tone] || tones.neutral;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 22,
        padding: '0 9px',
        borderRadius: 7,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 0.2,
        color: t.color,
        background: t.bg,
        border: `1px solid ${t.border}`,
        ...style,
      }}
    >
      {dot && <StatusDot color={t.color} size={6} />}
      {children}
    </span>
  );
}

export function StatusDot({ color = 'var(--text-faint)', size = 8, pulse = false }) {
  return (
    <span
      className={pulse ? 'cdt-pulse' : undefined}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        flex: '0 0 auto',
        boxShadow: pulse ? `0 0 0 0 ${color}` : 'none',
        '--cdt-pulse-color': color,
      }}
    />
  );
}
