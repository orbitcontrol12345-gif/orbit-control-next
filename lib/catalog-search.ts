/**
 * Match common ways of typing the exact same part number without dropping a
 * model suffix or broadening the match to neighbouring models. The Siemens
 * SIMATIC S7 groups are the 4/3/5/4 format printed on the catalog labels.
 */
export function partNumberSearchAliases(value: string): string[] {
  const raw = value.trim();
  if (!/^[a-z0-9 -]+$/i.test(raw)) return [];

  const compact = raw.replace(/[ -]/g, '').toUpperCase();
  if (compact.length < 6 || compact.length > 40 ||
      !/[A-Z]/.test(compact) || !/[0-9]/.test(compact)) return [];

  const aliases = new Set([compact]);
  const simatic = /^(6ES7)([A-Z0-9]{3})([A-Z0-9]{5})([A-Z0-9]{4})$/.exec(compact);
  if (simatic) {
    const [, family, series, main, suffix] = simatic;
    for (const first of ['', ' ', '-']) {
      for (const separator of ['-', ' ', '']) {
        aliases.add(`${family}${first}${series}${separator}${main}${separator}${suffix}`);
      }
    }
  }

  // The caller already searches the raw text.
  aliases.delete(raw.toUpperCase());
  return [...aliases];
}

export function exactPartSearchFilters(value: string): string[] {
  return partNumberSearchAliases(value).flatMap((alias) => [
    `part_number.ilike.${alias}`,
    `sku.ilike.${alias}`,
  ]);
}
