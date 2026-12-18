import { afterEach, describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { installFakeFetch } from '@test/fake-fetch';
import { createHttpCatalogRepository } from './http-catalog.repository';

let restore = () => {};

afterEach(() => restore());

describe('createHttpCatalogRepository', () => {
  it('lista los productos del API', async () => {
    const fake = installFakeFetch({ '/api/products': { status: 200, body: [{ id: 'p1' }] } });
    restore = fake.restore;

    const result = await createHttpCatalogRepository('http://api.test/').list();

    expect(result).toEqual(Result.ok([{ id: 'p1' }]));
    expect(fake.calls[0]?.url).toBe('http://api.test/api/products');
  });

  it('marca el catálogo como no disponible si el API falla', async () => {
    restore = installFakeFetch({ '/api/products': { status: 500, body: {} } }).restore;

    await expect(createHttpCatalogRepository('').list()).resolves.toEqual(
      Result.fail('UNAVAILABLE'),
    );
  });

  it('busca un producto y codifica el id', async () => {
    const fake = installFakeFetch({ '/api/products/a%20b': { status: 200, body: { id: 'a b' } } });
    restore = fake.restore;

    await expect(createHttpCatalogRepository('').find('a b')).resolves.toEqual(
      Result.ok({ id: 'a b' }),
    );
  });

  it('trata 404 y un id inválido como producto inexistente', async () => {
    restore = installFakeFetch({
      '/api/products/viejo': { status: 400, body: { message: 'uuid' } },
    }).restore;
    const repository = createHttpCatalogRepository('');

    await expect(repository.find('viejo')).resolves.toEqual(Result.ok(null));
    await expect(repository.find('otro')).resolves.toEqual(Result.ok(null));
  });

  it('separa un error del servidor de un producto inexistente', async () => {
    restore = installFakeFetch({ '/api/products/p1': { status: 503, body: {} } }).restore;
    const repository = createHttpCatalogRepository('');

    await expect(repository.find('p1')).resolves.toEqual(Result.fail('UNAVAILABLE'));
  });

  it('marca como no disponible una falla de red', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = () => Promise.reject(new TypeError('red'));
    restore = () => (globalThis.fetch = original);

    await expect(createHttpCatalogRepository('').find('p1')).resolves.toEqual(
      Result.fail('UNAVAILABLE'),
    );
  });
});
