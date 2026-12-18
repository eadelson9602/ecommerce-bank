/**
 * @jest-environment jsdom
 */
import { describe, expect, it } from '@jest/globals';
import { effectScope, nextTick, ref } from 'vue';

import { CATALOG_IMAGE_SIZES, useImagePreload } from './use-image-preload';

function preloads(): HTMLLinkElement[] {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"]')];
}

describe('useImagePreload', () => {
  it('precarga la imagen principal en AVIF y la cambia con la vista', async () => {
    const image = ref<{ avifSrcSet: string } | null>(null);
    const scope = effectScope();
    scope.run(() => useImagePreload(() => image.value));

    expect(preloads()).toHaveLength(0);
    image.value = { avifSrcSet: '/a-480.avif 480w' };
    await nextTick();

    const [link] = preloads();
    expect(link?.as).toBe('image');
    expect(link?.type).toBe('image/avif');
    expect(link?.getAttribute('imagesrcset')).toBe('/a-480.avif 480w');
    expect(link?.getAttribute('imagesizes')).toBe(CATALOG_IMAGE_SIZES);
    expect(link?.getAttribute('fetchpriority')).toBe('high');

    image.value = { avifSrcSet: '/b-480.avif 480w' };
    await nextTick();
    expect(preloads().map((item) => item.getAttribute('imagesrcset'))).toEqual([
      '/b-480.avif 480w',
    ]);

    scope.stop();
    expect(preloads()).toHaveLength(0);
  });
});
