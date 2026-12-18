export type { CatalogError, CatalogRepository } from './domain/catalog.repository';
export type { CatalogImage, CatalogProduct } from './domain/product';
export { createHttpCatalogRepository } from './infrastructure/http-catalog.repository';
export { default as ProductPhoto } from './presentation/components/ProductPhoto.vue';
export { useCatalog } from './presentation/composables/use-catalog';
export { catalogRoutes } from './presentation/routes';
export { createCatalogStore } from './presentation/store/catalog.store';
export type { CatalogState, ProductView } from './presentation/store/catalog.store';
