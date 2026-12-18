export const CATALOG_TTL_MS = 30_000;
export const MAX_UNITS_PER_LINE = 10;

export interface CatalogImage {
  src: string;
  webpSrcSet: string;
  avifSrcSet: string;
  width: number;
  height: number;
}

export interface CatalogProduct {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  availableUnits: number;
  image: CatalogImage;
}

export type StockMessageKey = 'stockEmpty' | 'stockOne' | 'stockMany';

export interface QuantityOption {
  label: string;
  value: number;
  disabled: boolean;
}

export function isCatalogFresh(loadedAt: number | null, now: number): boolean {
  return loadedAt !== null && now - loadedAt < CATALOG_TTL_MS;
}

export function stockMessageKey(availableUnits: number): StockMessageKey {
  if (availableUnits <= 0) return 'stockEmpty';
  if (availableUnits === 1) return 'stockOne';
  return 'stockMany';
}

export function isSoldOut(product: Pick<CatalogProduct, 'availableUnits'>): boolean {
  return product.availableUnits <= 0;
}

export function quantityOptions(
  availableUnits: number,
  max = MAX_UNITS_PER_LINE,
): QuantityOption[] {
  return Array.from({ length: max }, (_, index) => {
    const value = index + 1;
    return { label: String(value), value, disabled: value > availableUnits };
  });
}

export function filterProducts(
  products: readonly CatalogProduct[],
  query: string,
): CatalogProduct[] {
  const term = query.trim().toLowerCase();
  if (!term) return [...products];
  return products.filter((product) => product.name.toLowerCase().includes(term));
}
