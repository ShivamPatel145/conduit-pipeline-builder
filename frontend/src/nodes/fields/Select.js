// A themed dropdown replacing the native <select>, whose OS-rendered option list
// can't be styled to match a dark UI. We render our own listbox into a portal
// (also avoids clipping by the node card or scrollable inspector), with keyboard
// navigation and ARIA roles.

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../icons';

const MAX_MENU_HEIGHT = 264;

export function Select({ value, options = [], onChange, controlStyle, compact = false, accent, labelledBy }) {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const listboxId = useId();

  const current = value ?? options[0] ?? '';
  const selectedIndex = Math.max(0, options.indexOf(current));

  const openMenu = useCallback(() => {
    const el = triggerRef.current;
    if (el) setRect(el.getBoundingClientRect());
    setActiveIndex(selectedIndex);
    setOpen(true);
  }, [selectedIndex]);

  const close = useCallback(() => setOpen(false), []);

  const choose = useCallback(
    (opt) => {
      onChange(opt);
      setOpen(false);
      triggerRef.current?.focus();
    },
    [onChange]
  );

  // Close on any interaction outside the control (click, resize, canvas pan or
  // inspector scroll), since a fixed-position menu would drift from its trigger.
  // Scrolling inside the listbox itself is allowed.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      close();
    };
    const onScroll = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      close();
    };
    const dismiss = () => close();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', dismiss);
    window.addEventListener('wheel', onScroll, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('wheel', onScroll, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, close]);

  const onKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        close();
        triggerRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(options.length - 1, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (activeIndex >= 0) choose(options[activeIndex]);
        break;
      default:
        break;
    }
  };

  // Position the menu under (or above, when near the viewport bottom) the trigger.
  let menuPos = null;
  if (open && rect) {
    const estHeight = Math.min(MAX_MENU_HEIGHT, options.length * (compact ? 32 : 36) + 8);
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < estHeight + 12 && rect.top > spaceBelow;
    menuPos = {
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 1000,
      ...(flipUp
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    };
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="nodrag"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={labelledBy}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        style={{
          ...controlStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: 'pointer',
          textAlign: 'left',
          paddingRight: 9,
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current}</span>
        <Icon
          name="chevronDown"
          size={compact ? 13 : 15}
          color="var(--text-faint)"
          style={{ flex: '0 0 auto', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
        />
      </button>

      {open &&
        rect &&
        createPortal(
          <ul
            ref={menuRef}
            id={listboxId}
            role="listbox"
            className="cdt-scroll cdt-fade"
            style={{
              ...menuPos,
              margin: 0,
              padding: 4,
              listStyle: 'none',
              maxHeight: MAX_MENU_HEIGHT,
              overflowY: 'auto',
              background: 'var(--bg-elev)',
              border: '1px solid var(--border-strong)',
              borderRadius: 10,
              boxShadow: 'var(--shadow-overlay)',
            }}
          >
            {options.map((opt, i) => {
              const isSelected = opt === current;
              const isActive = i === activeIndex;
              return (
                <li
                  key={opt}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => choose(opt)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: compact ? '7px 9px' : '8px 10px',
                    borderRadius: 7,
                    cursor: 'pointer',
                    fontSize: compact ? 12.5 : 13.5,
                    color: isSelected ? accent || 'var(--accent)' : 'var(--text)',
                    fontWeight: isSelected ? 700 : 500,
                    background: isActive ? 'var(--bg-hover)' : 'transparent',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{opt}</span>
                  {isSelected && (
                    <Icon name="check" size={14} color={accent || 'var(--accent)'} style={{ flex: '0 0 auto' }} />
                  )}
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </>
  );
}
