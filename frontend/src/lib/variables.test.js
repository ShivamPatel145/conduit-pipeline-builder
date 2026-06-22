// Tests for the {{ variable }} parser and identifier validator.

import { parseVariables, isValidVariableName } from './variables';

describe('parseVariables', () => {
  test('extracts a single variable, ignoring surrounding whitespace', () => {
    expect(parseVariables('{{ input }}')).toEqual(['input']);
    expect(parseVariables('{{input}}')).toEqual(['input']);
    expect(parseVariables('{{   spaced   }}')).toEqual(['spaced']);
  });

  test('extracts multiple variables in first-seen order', () => {
    expect(parseVariables('{{ a }} then {{ b }} then {{ c }}')).toEqual(['a', 'b', 'c']);
  });

  test('de-duplicates repeated variables, keeping first-seen order', () => {
    expect(parseVariables('{{ x }} {{ y }} {{ x }}')).toEqual(['x', 'y']);
    expect(parseVariables('{{a}}{{a}}')).toEqual(['a']);
  });

  test('accepts valid identifier characters (letters, digits, _ and $)', () => {
    expect(parseVariables('{{ _private }} {{ $ref }} {{ a1b2 }}')).toEqual([
      '_private',
      '$ref',
      'a1b2',
    ]);
  });

  test('rejects invalid identifiers', () => {
    expect(parseVariables('{{ 1bad }}')).toEqual([]); // leading digit
    expect(parseVariables('{{ a-b }}')).toEqual([]); // hyphen
    expect(parseVariables('{{ a b }}')).toEqual([]); // space inside name
    expect(parseVariables('{{ }}')).toEqual([]); // empty
  });

  test('resolves a dotted path to its leading identifier', () => {
    expect(parseVariables('{{ user.name }}')).toEqual(['user']);
    expect(parseVariables('{{ user.name }} {{ user.email }}')).toEqual(['user']);
    expect(parseVariables('{{ a.b.c }}')).toEqual(['a']);
  });

  test('finds variables embedded in prose', () => {
    expect(parseVariables('Hello {{ name }}, your role is {{ role }}.')).toEqual([
      'name',
      'role',
    ]);
  });

  test('handles empty, non-string, and variable-free input safely', () => {
    expect(parseVariables('')).toEqual([]);
    expect(parseVariables(null)).toEqual([]);
    expect(parseVariables(undefined)).toEqual([]);
    expect(parseVariables(42)).toEqual([]);
    expect(parseVariables('no variables here')).toEqual([]);
  });
});

describe('isValidVariableName', () => {
  test('accepts valid JS identifiers', () => {
    expect(isValidVariableName('foo')).toBe(true);
    expect(isValidVariableName('_x')).toBe(true);
    expect(isValidVariableName('$ref')).toBe(true);
    expect(isValidVariableName('camelCase123')).toBe(true);
  });

  test('rejects invalid identifiers', () => {
    expect(isValidVariableName('1foo')).toBe(false);
    expect(isValidVariableName('a-b')).toBe(false);
    expect(isValidVariableName('a b')).toBe(false);
    expect(isValidVariableName('')).toBe(false);
    expect(isValidVariableName(null)).toBe(false);
  });
});
