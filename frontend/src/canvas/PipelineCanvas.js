// Wraps ReactFlow and wires it to the store: nodes, edges, change handlers,
// connections and drag-to-create from the library, plus the grid, controls and
// minimap. Nodes render via BaseNode and edges via PipelineEdge.

import { useCallback, useEffect, useRef } from 'react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  MiniMap,
  ConnectionLineType,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { useStore } from '../store/useStore';
import { nodeTypes } from '../nodes/nodeTypes';
import PipelineEdge from './PipelineEdge';
import { getNodeAccent } from '../nodes/registry';
import { DRAG_MIME } from '../components/NodeLibrary';
import EmptyState from '../components/EmptyState';
import CanvasControls from './CanvasControls';
import { NODE_WIDTH } from '../theme/tokens';

const edgeTypes = { pipeline: PipelineEdge };

const defaultEdgeOptions = {
  type: 'pipeline',
  animated: true,
};

export default function PipelineCanvas() {
  const wrapperRef = useRef(null);
  const { project, fitView } = useReactFlow();

  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const onNodesChange = useStore((s) => s.onNodesChange);
  const onEdgesChange = useStore((s) => s.onEdgesChange);
  const onConnect = useStore((s) => s.onConnect);
  const isValidConnection = useStore((s) => s.isValidConnection);
  const addNode = useStore((s) => s.addNode);
  const clearSelection = useStore((s) => s.clearSelection);
  const loadSeq = useStore((s) => s.loadSeq);

  // After a load/import (loadSeq bumps), fit the view to the new nodes, which may
  // sit far from the origin. The rAF lets ReactFlow measure them before fitting.
  useEffect(() => {
    if (!loadSeq) return undefined;
    const raf = requestAnimationFrame(() => fitView({ padding: 0.3, duration: 300 }));
    return () => cancelAnimationFrame(raf);
  }, [loadSeq, fitView]);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData(DRAG_MIME);
      if (!type) return;
      // project() (reactflow 11.8) expects container-relative coords, so subtract
      // the wrapper's rect first. (screenToFlowPosition isn't in this version.)
      const bounds = wrapperRef.current?.getBoundingClientRect();
      const point = bounds
        ? { x: e.clientX - bounds.left, y: e.clientY - bounds.top }
        : { x: e.clientX, y: e.clientY };
      const position = project(point);
      // Center the node roughly on the cursor.
      addNode(type, { x: position.x - NODE_WIDTH / 2, y: position.y - 40 });
    },
    [project, addNode]
  );

  const addStarter = useCallback(() => {
    addNode('customInput', { x: 0, y: 0 });
  }, [addNode]);

  return (
    <div ref={wrapperRef} style={{ position: 'relative', flex: 1, height: '100%', minWidth: 0 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onPaneClick={clearSelection}
        connectionLineType={ConnectionLineType.Bezier}
        connectionLineStyle={{ stroke: 'var(--accent)', strokeWidth: 2 }}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.25}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        deleteKeyCode={['Backspace', 'Delete']}
        fitViewOptions={{ padding: 0.3 }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.4}
          color="var(--grid)"
        />
        <CanvasControls />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => getNodeAccent(n.type)}
          nodeStrokeWidth={0}
          maskColor="var(--minimap-mask)"
          style={{
            background: 'var(--bg-panel)',
            border: '1px solid var(--border)',
            borderRadius: 11,
          }}
        />
      </ReactFlow>

      {nodes.length === 0 && <EmptyState onAddStarter={addStarter} />}
    </div>
  );
}
