import { Result } from '@/shared/domain/result';

import type { CatalogError, CatalogRepository } from '../domain/catalog.repository';
import { isCatalogFresh, type CatalogProduct } from '../domain/product';

export interface CatalogSnapshot {
  products: CatalogProduct[];
  loadedAt: number | null;
}

export interface LoadedCatalog {
  products: CatalogProduct[];
  loadedAt: number;
  fromCache: boolean;
}

export async function loadCatalog(
  repository: CatalogRepository,
  snapshot: CatalogSnapshot,
  now: number,
): Promise<Result<LoadedCatalog, CatalogError>> {
  if (snapshot.loadedAt !== null && isCatalogFresh(snapshot.loadedAt, now)) {
    return Result.ok({ products: snapshot.products, loadedAt: snapshot.loadedAt, fromCache: true });
  }
  const listed = await repository.list();
  if (!listed.ok) return listed;
  return Result.ok({ products: listed.value, loadedAt: now, fromCache: false });
}
