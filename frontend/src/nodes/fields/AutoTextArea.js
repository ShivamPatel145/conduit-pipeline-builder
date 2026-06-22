// A textarea that grows to fit its content (no scrollbar until a max height).
// Height is recomputed on value change, on mount, and on container resize (via
// ResizeObserver) so it stays correct when the node's width changes underneath.

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export function AutoTextArea({ value, onChange, minRows = 2, maxHeight = 320, style, ...rest }) {
  const ref = useRef(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto'; // reset so scrollHeight reflects content, not prior height
    const next = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [maxHeight]);

  // useLayoutEffect avoids a one-frame flash of the wrong height.
  useLayoutEffect(() => {
    resize();
  }, [value, resize]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => resize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [resize]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={minRows}
      onChange={(e) => {
        onChange(e);
        resize();
      }}
      style={{ resize: 'none', overflow: 'hidden', ...style }}
      {...rest}
    />
  );
}
