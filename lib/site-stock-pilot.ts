// Temporary site-only exception. Source: exact Orbit Business open-box inventory check.
// No stock quantity, catalog visibility, or marketplace data is written.
export const SITE_STOCK_PILOT = {
  sku: '940027821763',
  slug: '940027821763-ge-fanuc-ic200mdl940j-versamax-relay-output-module',
  partNumber: 'IC200MDL940J',
  condition: 'New – Open box',
  expiresAt: '2026-12-23T12:16:00Z',
} as const;

export type SiteStockStatus = 'out_of_stock' | 'check_availability';

export function getSiteStockStatus(
  row: { sku?: string; slug?: string; part_number?: string; condition?: string },
  now = Date.now(),
): SiteStockStatus | undefined {
  const pilot = SITE_STOCK_PILOT;
  if (row.sku !== pilot.sku || row.slug !== pilot.slug) return undefined;
  if (
    row.part_number?.trim().toUpperCase() !== pilot.partNumber ||
    row.condition !== pilot.condition ||
    now >= Date.parse(pilot.expiresAt)
  ) return 'check_availability';
  return 'out_of_stock';
}

export function siteStockLabel(status?: SiteStockStatus) {
  return status === 'out_of_stock' ? 'Out of stock'
    : status === 'check_availability' ? 'Check availability' : undefined;
}
