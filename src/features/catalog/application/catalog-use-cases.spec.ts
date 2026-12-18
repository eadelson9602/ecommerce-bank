import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';

import type { CatalogRepository } from '../domain/catalog.repository';
import type { CatalogProduct } from '../domain/product';
import { findProduct } from './find-product';
import { loadCatalog } from './load-catalog';

const cafe: CatalogProduct = {
  id: 'cafe',
  name: 'Café',
  description: 'Tostado medio',
  priceInCents: 1_850_000,
  availableUnits: 4,
  image: { src: '/c.webp', webpSrcSet: '', avifSrcSet: '', width: 768, height: 1024 },
};

function repository(overrides: Partial<CatalogRepository> = {}) {
  const calls = { list: 0, find: [] as string[] };
  const repo: CatalogRepository = {
    list: () => {
      calls.list += 1;
      return Promise.resolve(Result.ok([cafe]));
    },
    find: (id) => {
      calls.find.push(id);
      return Promise.resolve(Result.ok(id === 'cafe' ? cafe : null));
    },
    ...overrides,
  };
  return { repo, calls };
}

describe('loadCatalog', () => {
  it('reutiliza un catálogo fresco sin llamar al API', async () => {
    const { repo, calls } = repository();

    const result = await loadCatalog(repo, { products: [cafe], loadedAt: 1_000 }, 2_000);

    expect(result).toEqual(Result.ok({ products: [cafe], loadedAt: 1_000, fromCache: true }));
    expect(calls.list).toBe(0);
  });

  it('vuelve a pedir el catálogo vencido o sin cargar', async () => {
    const { repo, calls } = repository();

    await expect(loadCatalog(repo, { products: [], loadedAt: null }, 5_000)).resolves.toEqual(
      Result.ok({ products: [cafe], loadedAt: 5_000, fromCache: false }),
    );
    await loadCatalog(repo, { products: [cafe], loadedAt: 1 }, 40_000);
    expect(calls.list).toBe(2);
  });

  it('propaga la falla del repositorio', async () => {
    const { repo } = repository({ list: () => Promise.resolve(Result.fail('UNAVAILABLE')) });

    await expect(loadCatalog(repo, { products: [], loadedAt: null }, 1)).resolves.toEqual(
      Result.fail('UNAVAILABLE'),
    );
  });
});

describe('findProduct', () => {
  it('usa el producto ya cargado sin llamar al API', async () => {
    const { repo, calls } = repository();

    await expect(findProduct(repo, 'cafe', [cafe])).resolves.toEqual(Result.ok(cafe));
    expect(calls.find).toEqual([]);
  });

  it('pide el producto que no está en el listado', async () => {
    const { repo, calls } = repository();

    await expect(findProduct(repo, 'cafe', [])).resolves.toEqual(Result.ok(cafe));
    expect(calls.find).toEqual(['cafe']);
  });

  it('distingue un producto inexistente de un API caído', async () => {
    const { repo } = repository();
    const { repo: down } = repository({
      find: () => Promise.resolve(Result.fail('UNAVAILABLE')),
    });

    await expect(findProduct(repo, 'otro', [])).resolves.toEqual(Result.fail('MISSING'));
    await expect(findProduct(down, 'otro', [])).resolves.toEqual(Result.fail('UNAVAILABLE'));
  });
});
