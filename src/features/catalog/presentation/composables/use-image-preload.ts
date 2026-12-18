import { watchEffect } from 'vue';

import type { CatalogImage } from '../../domain/product';

export const CATALOG_IMAGE_SIZES = '(max-width: 64rem) 50vw, 18rem';

export function preloadLink(doc: Document, image: Pick<CatalogImage, 'avifSrcSet'>) {
  const link = doc.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.type = 'image/avif';
  link.setAttribute('imagesrcset', image.avifSrcSet);
  link.setAttribute('imagesizes', CATALOG_IMAGE_SIZES);
  link.setAttribute('fetchpriority', 'high');
  return link;
}

// Solo la imagen principal de la vista se precarga; el resto entra con loading="lazy".
export function useImagePreload(
  source: () => Pick<CatalogImage, 'avifSrcSet'> | null | undefined,
  doc: Document = document,
): void {
  watchEffect((onCleanup) => {
    const image = source();
    if (!image) return;
    const link = preloadLink(doc, image);
    doc.head.append(link);
    onCleanup(() => link.remove());
  });
}
