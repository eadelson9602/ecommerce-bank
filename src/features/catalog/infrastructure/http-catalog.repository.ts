import { Result } from '@/shared/domain/result';
import { apiJson, apiStatus } from '@/shared/infrastructure/http/api-client';

import type { CatalogRepository } from '../domain/catalog.repository';
import type { CatalogProduct } from '../domain/product';

// 400 llega cuando el id no es un UUID v7: para la tienda es un producto que no existe.
const NOT_FOUND_STATUSES = new Set([400, 404]);

export function createHttpCatalogRepository(apiBase: string): CatalogRepository {
  return {
    async list() {
      try {
        return Result.ok(await apiJson<CatalogProduct[]>(apiBase, '/api/products'));
      } catch {
        return Result.fail('UNAVAILABLE');
      }
    },
    async find(id) {
      try {
        const path = `/api/products/${encodeURIComponent(id)}`;
        return Result.ok(await apiJson<CatalogProduct>(apiBase, path));
      } catch (error) {
        const status = apiStatus(error);
        if (status !== undefined && NOT_FOUND_STATUSES.has(status)) return Result.ok(null);
        return Result.fail('UNAVAILABLE');
      }
    },
  };
}
