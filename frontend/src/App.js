// Application shell: lays out the header, library, canvas and inspector, holds
// the bit of app-level UI state (result modal, toast), and orchestrates the
// run -> backend -> modal flow plus persistence (autosave + import/export).
// Graph state lives in the store.

import { useCallback, useState } from 'react';
import { useTheme } from './theme/useTheme';
import { useStore } from './store/useStore';
import { usePersistence } from './hooks/usePersistence';
import { submitPipeline } from './lib/submit';
import { downloadPipeline, readPipelineFile, snapshot } from './lib/persistence';

import TopBar from './components/TopBar';
import NodeLibrary from './components/NodeLibrary';
import PipelineCanvas from './canvas/PipelineCanvas';
import Inspector from './components/Inspector';
import ValidationModal from './components/ValidationModal';
import Toast from './components/Toast';

export default function App() {
  const { rootRef, theme } = useTheme();

  const nodes = useStore((s) => s.nodes);
  const workflowName = useStore((s) => s.workflowName);
  const setWorkflowName = useStore((s) => s.setWorkflowName);
  const loadGraph = useStore((s) => s.loadGraph);
  const clearGraph = useStore((s) => s.clearGraph);
  const setRunning = useStore((s) => s.setRunning);
  const running = useStore((s) => s.running);

  const { saveState } = usePersistence();

  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'info') => {
    setToast((t) => ({ message, tone, key: (t?.key ?? 0) + 1 }));
  }, []);

  // Stable identities: the modal/toast effects (focus trap, dismiss timer) key off
  // these, so inline callbacks would re-fire on every render.
  const dismissToast = useCallback(() => setToast(null), []);
  const closeResult = useCallback(() => setResult(null), []);

  // Serialize the graph, POST it to the backend, show the response in the modal.
  const runPipeline = useCallback(async () => {
    if (useStore.getState().running) return;
    setRunning(true);
    setResult(null);
    const started = Date.now();
    const res = await submitPipeline(useStore.getState().nodes, useStore.getState().edges);
    const elapsed = Date.now() - started;
    // Keep the running indicator visible briefly for a smooth transition.
    window.setTimeout(() => {
      setRunning(false);
      setResult(res);
    }, Math.max(0, 450 - elapsed));
  }, [setRunning]);

  // Stable "run again" for the modal (closes it, then re-runs).
  const runAgain = useCallback(() => {
    setResult(null);
    runPipeline();
  }, [runPipeline]);

  // Persistence: export the current pipeline to a JSON file.
  const handleExport = useCallback(() => {
    const { nodes, edges, workflowName } = useStore.getState();
    if (!nodes.length) return;
    downloadPipeline(snapshot({ nodes, edges, workflowName }));
    showToast('Pipeline exported');
  }, [showToast]);

  // Persistence: import a pipeline from a user-selected JSON file.
  const handleImport = useCallback(
    async (file) => {
      try {
        const graph = await readPipelineFile(file);
        loadGraph(graph);
        const n = graph.nodes.length;
        const noun = (count) => `${count} node${count === 1 ? '' : 's'}`;
        if (graph.skipped > 0) {
          // Don't claim a clean import when unsupported nodes were discarded.
          showToast(`Imported ${noun(n)} — skipped ${noun(graph.skipped)} of an unknown type`, 'error');
        } else {
          showToast(`Imported ${noun(n)}`);
        }
      } catch (err) {
        showToast(err.message || 'Could not import that file.', 'error');
      }
    },
    [loadGraph, showToast]
  );

  // Persistence: clear the canvas to start a new pipeline (with confirmation).
  const handleClear = useCallback(() => {
    if (!useStore.getState().nodes.length) return;
    if (!window.confirm('Clear the canvas? This removes all nodes and edges.')) return;
    clearGraph();
    showToast('Canvas cleared');
  }, [clearGraph, showToast]);

  return (
    <div
      ref={rootRef}
      data-theme={theme}
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-app)',
        color: 'var(--text)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <TopBar
        workflowName={workflowName}
        onWorkflowNameChange={setWorkflowName}
        onRun={runPipeline}
        running={running}
        nodeCount={nodes.length}
        saveState={saveState}
        onExport={handleExport}
        onImport={handleImport}
        onClear={handleClear}
      />

      {running && <div className="cdt-progress" />}

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <NodeLibrary />
        <PipelineCanvas />
        <Inspector />
      </div>

      {result && (
        <ValidationModal result={result} onClose={closeResult} onRunAgain={runAgain} />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
