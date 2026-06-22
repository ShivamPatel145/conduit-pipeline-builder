// Measure rendered text width without touching the DOM, used to grow the Text
// node to fit its content. A single shared canvas context keeps it allocation-
// free across keystrokes.

let ctx = null;

function getContext() {
  if (ctx) return ctx;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  ctx = canvas.getContext('2d');
  return ctx;
}

// Width in px of the longest line in `text` for the given CSS `font` shorthand.
export function measureLongestLine(text, font) {
  const context = getContext();
  if (!context) return 0;
  context.font = font;
  let max = 0;
  for (const line of String(text || '').split('\n')) {
    const w = context.measureText(line).width;
    if (w > max) max = w;
  }
  return max;
}
