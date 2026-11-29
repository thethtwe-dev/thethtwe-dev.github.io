import { describe, expect, it } from 'vitest';

import {
  dartFieldName,
  sanitizeRootName,
  singularize,
  splitWords,
  toCamelCase,
  toKebabCase,
  toPascalCase,
  toSnakeCase,
  toTypeName,
} from './naming';

describe('word splitting and casing', () => {
  it.each([
    ['user_name', ['user', 'name']],
    ['display-name', ['display', 'name']],
    ['userName', ['user', 'Name']],
    ['HTTPStatusCode', ['HTTP', 'Status', 'Code']],
    ['it’s ok', ['its', 'ok']],
    ['  spaced  out ', ['spaced', 'out']],
    ['日本語', []],
  ])('%j → %j', (input, words) => {
    expect(splitWords(input)).toEqual(words);
  });

  it('converts between styles', () => {
    expect(toCamelCase('user_name')).toBe('userName');
    expect(toCamelCase('userID')).toBe('userId');
    expect(toPascalCase('order-items')).toBe('OrderItems');
    expect(toSnakeCase('RootModel')).toBe('root_model');
    expect(toKebabCase('RootModel')).toBe('root-model');
  });
});

describe('dartFieldName', () => {
  it('camelCases keys and keeps them valid and non-reserved', () => {
    expect(dartFieldName('created_at')).toBe('createdAt');
    expect(dartFieldName('class')).toBe('classValue');
    expect(dartFieldName('is')).toBe('isValue');
    expect(dartFieldName('toJson')).toBe('toJsonValue');
    expect(dartFieldName('2fa_enabled')).toBe('field2faEnabled');
    expect(dartFieldName('$ref')).toBe('ref');
    expect(dartFieldName('名前')).toBe('field');
  });
});

describe('type names', () => {
  it('produces PascalCase names that avoid core types', () => {
    expect(toTypeName('line_items')).toBe('LineItems');
    expect(toTypeName('map')).toBe('MapModel');
    expect(toTypeName('string')).toBe('StringModel');
    expect(toTypeName('3d')).toBe('Model3d');
  });

  it('sanitizes the root name', () => {
    expect(sanitizeRootName('')).toBe('RootModel');
    expect(sanitizeRootName('  user profile ')).toBe('UserProfile');
    expect(sanitizeRootName('api-response!')).toBe('ApiResponse');
    expect(sanitizeRootName('123')).toBe('RootModel123');
  });

  it.each([
    ['Orders', 'Order'],
    ['Categories', 'Category'],
    ['Addresses', 'Address'],
    ['Boxes', 'Box'],
    ['Status', 'StatusItem'],
    ['Data', 'DataItem'],
    ['Children', 'ChildrenItem'],
  ])('singularize(%s) → %s', (plural, singular) => {
    expect(singularize(plural)).toBe(singular);
  });
});
