// Temporary site-only exception. Source: exact Orbit Business open-box inventory check.
// No stock quantity, catalog visibility, or marketplace data is written.
export const SITE_STOCK_PILOTS = [{
  sku: '940027821763',
  slug: '940027821763-ge-fanuc-ic200mdl940j-versamax-relay-output-module',
  partNumber: 'IC200MDL940J',
  brand: 'GE FANUC',
  condition: 'New – Open box',
  expiresAt: '2026-12-23T12:16:00Z',
}, {
  sku: '940042814172',
  slug: '940042814172-bartec-pt100-measuring-transducer-07-7311-93t4-7350',
  partNumber: '07-7311-93T4/7350',
  brand: 'BARTEC',
  condition: 'New – Open box',
  expiresAt: '2026-12-23T12:16:00Z',
}] as const;

export type SiteStockStatus = 'out_of_stock' | 'check_availability';

export function getSiteStockStatus(
  row: { sku?: string; slug?: string; part_number?: string; brand?: string; condition?: string },
  now = Date.now(),
): SiteStockStatus | undefined {
  const pilot = SITE_STOCK_PILOTS.find(({ sku, slug }) => row.sku === sku && row.slug === slug);
  if (!pilot) return undefined;
  if (
    row.part_number?.trim().toUpperCase() !== pilot.partNumber ||
    row.brand?.trim().toUpperCase() !== pilot.brand ||
    row.condition !== pilot.condition ||
    now >= Date.parse(pilot.expiresAt)
  ) return 'check_availability';
  return 'out_of_stock';
}

export function siteStockLabel(status?: SiteStockStatus) {
  return status === 'out_of_stock' ? 'Out of stock'
    : status === 'check_availability' ? 'Check availability' : undefined;
}
