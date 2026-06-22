// A bezier edge colored by its source node's accent (set on edge.data.color by
// the store), with an animated dashed overlay for flow direction and a wide
// invisible path beneath it to make selection easier.

import { BaseEdge, getBezierPath } from 'reactflow';

export default function PipelineEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style = {},
  data,
  selected,
}) {
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const color = data?.color || 'var(--accent)';

  return (
    <>
      {/* Wide invisible hit area for easier selection. */}
      <path d={path} fill="none" stroke="transparent" strokeWidth={16} style={{ cursor: 'pointer' }} />
      {/* Solid base wire. */}
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: color,
          strokeWidth: selected ? 3 : 2,
          opacity: selected ? 1 : 0.55,
        }}
      />
      {/* Animated dashed flow overlay. */}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={selected ? 3 : 2}
        strokeDasharray="5 6"
        className="cdt-edge-flow"
        style={{ pointerEvents: 'none' }}
      />
    </>
  );
}
