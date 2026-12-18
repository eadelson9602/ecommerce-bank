import { Result } from '@/shared/domain/result';

import type { CatalogError, CatalogRepository } from '../domain/catalog.repository';
import type { CatalogProduct } from '../domain/product';

export type FindProductError = CatalogError | 'MISSING';

export async function findProduct(
  repository: CatalogRepository,
  id: string,
  cached: readonly CatalogProduct[],
): Promise<Result<CatalogProduct, FindProductError>> {
  const hit = cached.find((product) => product.id === id);
  if (hit) return Result.ok(hit);
  const found = await repository.find(id);
  if (!found.ok) return found;
  return found.value ? Result.ok(found.value) : Result.fail('MISSING');
}
