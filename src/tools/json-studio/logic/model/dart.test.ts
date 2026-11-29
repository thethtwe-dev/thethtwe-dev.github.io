import { describe, expect, it } from 'vitest';

import { parseJson } from '../parse';
import { generateDart } from './dart';

function dart(json: string, copyWith = false, rootName = 'RootModel') {
  const parsed = parseJson(json);
  if (!parsed.ok) throw new Error(parsed.error.message);
  const result = generateDart(parsed.value, rootName, { copyWith });
  if (!result.ok) throw new Error(result.message);
  return result.code;
}

describe('generateDart', () => {
  it('maps scalar types, distinguishing int / double / num by the JSON lexeme', () => {
    const code = dart('{"a":1,"b":1.0,"c":true,"d":"x","e":[1,2.5]}');
    expect(code).toContain('final int a;');
    expect(code).toContain('final double b;');
    expect(code).toContain('final bool c;');
    expect(code).toContain('final String d;');
    expect(code).toContain('final List<num> e;');
    expect(code).toContain("b: (json['b'] as num).toDouble(),");
  });

  it('camelCases fields while preserving the original JSON keys', () => {
    const code = dart('{"user_name":"a","display-name":"b"}');
    expect(code).toContain('required this.userName,');
    expect(code).toContain("userName: json['user_name'] as String,");
    expect(code).toContain("'display-name': displayName,");
  });

  it('generates const constructors, fromJson, toJson and optional copyWith', () => {
    const code = dart('{"id":1}', true);
    expect(code).toContain('const RootModel({');
    expect(code).toContain('factory RootModel.fromJson(Map<String, dynamic> json) {');
    expect(code).toContain('Map<String, dynamic> toJson() {');
    expect(code).toContain('RootModel copyWith({');
    expect(code).toContain('id: id ?? this.id,');
    expect(dart('{"id":1}', false)).not.toContain('copyWith');
  });

  it('merges array-of-object schemas: optional and nullable fields become nullable', () => {
    const code = dart('{"items":[{"id":1,"note":null},{"id":2,"note":"x","extra":true}]}');
    expect(code).toContain('final List<Item> items;');
    expect(code).toContain('class Item {');
    expect(code).toContain('final String? note;');
    expect(code).toContain('final bool? extra;');
    expect(code).toContain('this.extra,');
    expect(code).toContain("if (extra != null) 'extra': extra,");
    expect(code).toContain("'note': note,");
  });

  it('handles nested classes, nested lists, empty lists and null-only values', () => {
    const code = dart('{"geo":{"lat":1.5},"grid":[[1]],"empty":[],"none":null,"objs":[[{"x":1}]]}');
    expect(code).toContain("geo: Geo.fromJson(json['geo'] as Map<String, dynamic>),");
    expect(code).toContain('final List<List<int>> grid;');
    expect(code).toContain('final List<dynamic> empty;');
    expect(code).toContain('final dynamic none;');
    // One singular step per array level: objs → Obj → ObjItem.
    expect(code).toContain('final List<List<ObjItem>> objs;');
    expect(code).toContain(
      "'objs': objs.map((e) => e.map((e1) => e1.toJson()).toList()).toList(),",
    );
  });

  it('handles nullable nested objects and lists', () => {
    const code = dart('{"rows":[{"geo":{"lat":1},"tags":["a"]},{"geo":null,"tags":null}]}');
    expect(code).toContain(
      "geo: json['geo'] == null ? null : Geo.fromJson(json['geo'] as Map<String, dynamic>),",
    );
    expect(code).toContain(
      "tags: (json['tags'] as List<dynamic>?)?.map((e) => e as String).toList(),",
    );
    expect(code).toContain("'geo': geo?.toJson(),");
  });

  it('reuses one class for identical shapes and disambiguates different ones', () => {
    const same = dart('{"home":{"city":"a"},"work":{"city":"b"}}');
    // RootModel + one shared Home class (work reuses it).
    expect(same.match(/^class /gm)).toHaveLength(2);
    expect(same).toContain('final Home work;');
    const clash = dart('{"a":{"item":{"x":1}},"b":{"item":{"y":"z"}}}');
    expect(clash).toContain('class Item {');
    expect(clash).toContain('class BItem {');
  });

  it('escapes keys in Dart string literals', () => {
    const code = dart('{"$ref":"a","it\'s":"b","back\\\\slash":"c"}');
    expect(code).toContain("json['\\$ref']");
    expect(code).toContain("json['it\\'s']");
    expect(code).toContain("json['back\\\\slash']");
  });

  it('supports an array of objects at the root', () => {
    const code = dart('[{"a":1},{"a":2}]', false, 'User');
    expect(code).toContain('class User {');
    expect(code).toContain('.map((e) => User.fromJson(e as Map<String, dynamic>))');
  });

  it('rejects roots that cannot become Dart classes', () => {
    for (const json of ['"x"', '[1,2]', '[]', 'null']) {
      const parsed = parseJson(json);
      if (!parsed.ok) throw new Error('parse');
      expect(generateDart(parsed.value, 'RootModel', { copyWith: false })).toMatchObject({
        ok: false,
      });
    }
  });

  it('generates a valid empty class', () => {
    const code = dart('{"meta":{}}', true);
    expect(code).toContain('const Meta();');
    expect(code).toContain('Map<String, dynamic> toJson() => <String, dynamic>{};');
  });
});
