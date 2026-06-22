// ReactFlow node-type map. Every type points at the same BaseNode component, so
// this is generated from the registry and never edited by hand.

import BaseNode from './BaseNode';
import { NODE_TYPES } from './registry';

export const nodeTypes = NODE_TYPES.reduce((map, type) => {
  map[type] = BaseNode;
  return map;
}, {});

export default nodeTypes;
