import assert from 'node:assert/strict';
import test from 'node:test';
import { exactPartSearchFilters, partNumberSearchAliases } from './catalog-search';

test('SIMATIC compact, half-formatted and label numbers retain all characters', () => {
  const reference = '6ES7 460-0AA01-0AB0';
  for (const input of ['6ES74600AA010AB0', '6es7460-0aa01-0ab0']) {
    const versions = partNumberSearchAliases(input);
    assert.ok(versions.includes(reference));
    assert.ok(versions.every((number) => number.replace(/[ -]/g, '') === '6ES74600AA010AB0'));
  }
  assert.ok(partNumberSearchAliases(reference).includes('6ES74600AA010AB0'));
});

test('hyphenated input can match a compact reference without adding fuzzy filters', () => {
  assert.deepEqual(exactPartSearchFilters('ABC-1234'), [
    'part_number.ilike.ABC1234',
    'sku.ilike.ABC1234',
  ]);
  for (const text of ['Siemens', '48250093', 'A1', 'a1%b2_c3', 'ABC12,DEF34']) {
    assert.deepEqual(exactPartSearchFilters(text), []);
  }
});
