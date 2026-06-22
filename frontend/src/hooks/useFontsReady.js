// Re-render once web fonts finish loading. Canvas text measurement (the Text
// node's content-driven width) reads metrics from the current font; before the
// web font loads that's a narrower fallback face that would clip text, so nodes
// re-measure once this flips true. Returns true immediately when the Font Loading
// API is missing, so test/non-browser environments are safe.

import { useEffect, useState } from 'react';

// Module-level cache: once fonts are ready they stay ready for the session, so
// later-mounted nodes start in the correct state without re-awaiting.
let fontsReady = false;

export function useFontsReady() {
  const [ready, setReady] = useState(fontsReady);

  useEffect(() => {
    if (ready) return undefined;
    if (typeof document === 'undefined' || !document.fonts) {
      setReady(true);
      return undefined;
    }
    let active = true;
    document.fonts.ready.then(() => {
      fontsReady = true;
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [ready]);

  return ready;
}
