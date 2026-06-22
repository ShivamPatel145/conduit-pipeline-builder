// One <Icon name="text" size={16} /> component over a name -> lucide-react map.
// The registry and components reference icons by these string keys; a new node
// type just needs one more entry in the map below.

import {
  Workflow,
  LogIn,
  LogOut,
  Type,
  Sparkles,
  Filter,
  Globe,
  Sigma,
  Split,
  Library,
  Search,
  Play,
  X,
  Trash2,
  Plus,
  Minus,
  Maximize,
  ChevronDown,
  Check,
  AlertTriangle,
  Moon,
  Sun,
  Layers,
  Grip,
  GripVertical,
  Download,
  Upload,
  FilePlus2,
} from 'lucide-react';

// Semantic name -> lucide glyph. Names match the registry's `icon` keys.
const MAP = {
  // brand
  conduit: Workflow,

  // node glyphs
  input: LogIn,
  output: LogOut,
  text: Type,
  ai: Sparkles,
  filter: Filter,
  http: Globe,
  math: Sigma,
  condition: Split,
  knowledge: Library,

  // ui
  search: Search,
  play: Play,
  close: X,
  trash: Trash2,
  plus: Plus,
  minus: Minus,
  fit: Maximize,
  chevronDown: ChevronDown,
  check: Check,
  warning: AlertTriangle,
  moon: Moon,
  sun: Sun,
  layers: Layers,
  grip: GripVertical,
  drag: Grip,
  download: Download,
  upload: Upload,
  file: FilePlus2,
};

export function Icon({ name, size = 16, color = 'currentColor', strokeWidth = 2, style, className }) {
  const Glyph = MAP[name];
  if (!Glyph) return null;
  return (
    <Glyph
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      style={style}
      className={className}
      aria-hidden
      focusable={false}
    />
  );
}

export const ICON_NAMES = Object.keys(MAP);
