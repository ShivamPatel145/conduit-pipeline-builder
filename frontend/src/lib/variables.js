// Parses {{ variable }} tokens out of the Text node template, one input handle
// per variable. Rules: whitespace inside the braces is ignored, only valid JS
// identifiers count ({{ 1bad }} / {{ a-b }} are skipped), duplicates collapse to
// one (first-seen order), and a dotted path resolves to its leading identifier
// (so {{ user.name }} binds a single `user` handle).

// A JS identifier: starts with a letter, _ or $, then letters/digits/_/$.
const IDENTIFIER = '[A-Za-z_$][A-Za-z0-9_$]*';

// Capture the *leading* identifier inside the braces; allow (but discard) a
// trailing dotted path so `{{ user.name }}` resolves to `user`.
const VARIABLE_RE = new RegExp(`\\{\\{\\s*(${IDENTIFIER})(?:\\.[A-Za-z0-9_$]+)*\\s*\\}\\}`, 'g');

// Ordered, de-duplicated list of variable names found in a template.
export function parseVariables(template) {
  if (!template || typeof template !== 'string') return [];
  const seen = new Set();
  const out = [];
  let match;
  VARIABLE_RE.lastIndex = 0;
  while ((match = VARIABLE_RE.exec(template)) !== null) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  }
  return out;
}

// True when `name` is a syntactically valid variable identifier.
export function isValidVariableName(name) {
  return new RegExp(`^${IDENTIFIER}$`).test(name || '');
}
