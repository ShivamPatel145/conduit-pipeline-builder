// Connects the store to localStorage: hydrate once from the last autosave on
// mount, then debounce-save whenever nodes/edges/name change. Lives outside the
// store so the store stays pure and testable. Returns a coarse save state for
// the header's autosave badge.

import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { loadFromStorage, saveToStorage, snapshot } from '../lib/persistence';

const DEBOUNCE_MS = 400;

export function usePersistence() {
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving'
  const hydrated = useRef(false);

  // Hydrate once. The guard also covers React StrictMode's double-invoke in dev.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const saved = loadFromStorage();
    if (saved && saved.nodes.length) {
      useStore.getState().loadGraph(saved);
    }
  }, []);

  // Autosave: only react to graph/name changes, not selection/hover/run flags.
  useEffect(() => {
    let timer;
    const persist = () => {
      const { nodes, edges, workflowName } = useStore.getState();
      saveToStorage(snapshot({ nodes, edges, workflowName }));
      setSaveState('saved');
    };
    const unsub = useStore.subscribe((state, prev) => {
      if (!hydrated.current) return;
      if (
        state.nodes === prev.nodes &&
        state.edges === prev.edges &&
        state.workflowName === prev.workflowName
      ) {
        return;
      }
      setSaveState('saving');
      clearTimeout(timer);
      timer = setTimeout(persist, DEBOUNCE_MS);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, []);

  return { saveState };
}
