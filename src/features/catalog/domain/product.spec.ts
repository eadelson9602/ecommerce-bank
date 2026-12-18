import { describe, expect, it } from '@jest/globals';

import {
  CATALOG_TTL_MS,
  filterProducts,
  isCatalogFresh,
  isSoldOut,
  quantityOptions,
  stockMessageKey,
  type CatalogProduct,
} from './product';

const product = (name: string, availableUnits = 3): CatalogProduct => ({
  id: name,
  name,
  description: '',
  priceInCents: 100,
  availableUnits,
  image: { src: '', webpSrcSet: '', avifSrcSet: '', width: 1, height: 1 },
});

describe('producto del catálogo', () => {
  it('reutiliza el catálogo durante 30 segundos', () => {
    expect(isCatalogFresh(null, 1_000)).toBe(false);
    expect(isCatalogFresh(1_000, 1_000 + CATALOG_TTL_MS - 1)).toBe(true);
    expect(isCatalogFresh(1_000, 1_000 + CATALOG_TTL_MS)).toBe(false);
  });

  it('elige el mensaje de stock según las unidades', () => {
    expect(stockMessageKey(0)).toBe('stockEmpty');
    expect(stockMessageKey(-1)).toBe('stockEmpty');
    expect(stockMessageKey(1)).toBe('stockOne');
    expect(stockMessageKey(4)).toBe('stockMany');
    expect(isSoldOut({ availableUnits: 0 })).toBe(true);
    expect(isSoldOut({ availableUnits: 2 })).toBe(false);
  });

  it('ofrece de 1 a 10 unidades y bloquea las que superan el stock', () => {
    const options = quantityOptions(3);

    expect(options).toHaveLength(10);
    expect(options[0]).toEqual({ label: '1', value: 1, disabled: false });
    expect(options[2]?.disabled).toBe(false);
    expect(options[3]?.disabled).toBe(true);
    expect(quantityOptions(5, 2).map((option) => option.value)).toEqual([1, 2]);
  });

  it('filtra por nombre sin importar mayúsculas ni espacios', () => {
    const products = [product('Café de origen'), product('Taza de cerámica')];

    expect(filterProducts(products, '  CAFÉ ')).toEqual([products[0]]);
    expect(filterProducts(products, '')).toEqual(products);
    expect(filterProducts(products, '')).not.toBe(products);
    expect(filterProducts(products, 'molino')).toEqual([]);
  });
});
