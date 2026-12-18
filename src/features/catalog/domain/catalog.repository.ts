import type { Result } from '@/shared/domain/result';

import type { CatalogProduct } from './product';

export type CatalogError = 'UNAVAILABLE';

export interface CatalogRepository {
  list(): Promise<Result<CatalogProduct[], CatalogError>>;
  find(id: string): Promise<Result<CatalogProduct | null, CatalogError>>;
}
