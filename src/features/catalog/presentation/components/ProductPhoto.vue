<script setup lang="ts">
import type { CatalogImage } from '../../domain/product';
import { CATALOG_IMAGE_SIZES } from '../composables/use-image-preload';

defineProps<{
  image: CatalogImage;
  alt: string;
  priority: boolean;
}>();
</script>

<template>
  <picture class="product-photo">
    <source type="image/avif" :srcset="image.avifSrcSet" :sizes="CATALOG_IMAGE_SIZES" />
    <source type="image/webp" :srcset="image.webpSrcSet" :sizes="CATALOG_IMAGE_SIZES" />
    <img
      :src="image.src"
      :alt="alt"
      :width="image.width"
      :height="image.height"
      :sizes="CATALOG_IMAGE_SIZES"
      :loading="priority ? 'eager' : 'lazy'"
      decoding="async"
      :fetchpriority="priority ? 'high' : 'low'"
    />
  </picture>
</template>
