import assert from 'node:assert/strict';
import test from 'node:test';
import { getSiteStockStatus, SITE_STOCK_PILOT, siteStockLabel } from './site-stock-pilot';

const { sku, slug, partNumber: part_number, condition, expiresAt } = SITE_STOCK_PILOT;
const row = { sku, slug, part_number, condition };
const expiry = Date.parse(expiresAt);

test('only the exact checked listing is out of stock before expiry', () => {
  assert.equal(getSiteStockStatus(row, expiry - 1), 'out_of_stock');
  assert.equal(siteStockLabel(getSiteStockStatus(row, expiry - 1)), 'Out of stock');
  assert.equal(getSiteStockStatus({ ...row, sku: 'another' }, expiry - 1), undefined);
  assert.equal(getSiteStockStatus({ ...row, slug: 'another' }, expiry - 1), undefined);
});

test('expired or mismatched stock cannot be claimed as verified', () => {
  assert.equal(getSiteStockStatus(row, expiry), 'check_availability');
  assert.equal(getSiteStockStatus({ ...row, condition: 'Used' }, expiry - 1), 'check_availability');
  assert.equal(getSiteStockStatus({ ...row, part_number: 'IC200MDL940' }, expiry - 1), 'check_availability');
  assert.equal(siteStockLabel('check_availability'), 'Check availability');
  assert.equal(siteStockLabel(undefined), undefined);
});
