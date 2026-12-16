import assert from 'node:assert/strict';
import test from 'node:test';
import { getSiteStockStatus, SITE_STOCK_PILOTS, SITE_STOCK_SKU_FILTER, siteStockLabel } from './site-stock-pilot';

for (const pilot of SITE_STOCK_PILOTS) {
  const { sku, slug, partNumber: part_number, brand, condition, expiresAt } = pilot;
  const row = { sku, slug, part_number, brand: brand.toLowerCase(), condition };
  const expiry = Date.parse(expiresAt);

  test(`only the verified listing ${sku} is labelled Out of stock before expiry`, () => {
    assert.equal(getSiteStockStatus(row, expiry - 1), 'out_of_stock');
    assert.equal(siteStockLabel(getSiteStockStatus(row, expiry - 1)), 'Out of stock');
    assert.equal(getSiteStockStatus({ ...row, sku: 'another' }, expiry - 1), undefined);
    assert.equal(getSiteStockStatus({ ...row, slug: 'another' }, expiry - 1), 'check_availability');
  });

  test(`expired or mismatched identity ${sku} falls back to Check availability`, () => {
    assert.equal(getSiteStockStatus(row, expiry), 'check_availability');
    assert.equal(getSiteStockStatus({ ...row, condition: condition === 'Used' ? 'New' : 'Used' }, expiry - 1), 'check_availability');
    assert.equal(getSiteStockStatus({ ...row, part_number: part_number + '-X' }, expiry - 1), 'check_availability');
    assert.equal(getSiteStockStatus({ ...row, brand: 'Other' }, expiry - 1), 'check_availability');
    assert.equal(siteStockLabel('check_availability'), 'Check availability');
    assert.equal(siteStockLabel(undefined), undefined);
  });
}

test('includes every reviewed SKU in a single compact in-stock filter', () => {
  const skus = SITE_STOCK_PILOTS.map(pilot => pilot.sku);
  assert.equal(skus.length, new Set(skus).size);
  assert.ok(skus.every(sku => /^\d{12}$/.test(sku)));
  assert.deepEqual(SITE_STOCK_SKU_FILTER, 'sku.is.null,sku.not.in.(' + skus.join(',') + ')');
  assert.ok(SITE_STOCK_SKU_FILTER.length < 2048);
});
