<script setup lang="ts">
import type { CardBrand } from '../../domain/card';

defineProps<{ brand: CardBrand }>();
</script>

<template>
  <span class="quote-sheet__brand-chip" :data-brand="brand">
    <svg
      v-if="brand === 'visa'"
      viewBox="0 0 48 24"
      width="36"
      height="18"
      aria-hidden="true"
      class="brand-logo"
    >
      <rect width="48" height="24" rx="4" fill="#ffffff" />
      <path d="M19.8 16.8h-2.7l1.7-9.6h2.7l-1.7 9.6z" fill="#1a1f71" />
      <path
        d="M30.4 7.4c-.6-.2-1.4-.4-2.5-.4-2.8 0-4.7 1.4-4.7 3.4 0 1.5 1.4 2.3 2.5 2.8 1.1.5 1.5.8 1.5 1.3 0 .7-.9 1-1.7 1-1.1 0-1.8-.2-2.7-.5l-.4-.2-.4 2.3c.7.3 1.9.5 3.2.5 3 0 4.9-1.4 4.9-3.5 0-1.2-.8-2.1-2.4-2.8-1-.5-1.6-.8-1.6-1.3 0-.4.5-.9 1.6-.9.9 0 1.6.2 2.1.4l.3.1.3-2.2z"
        fill="#1a1f71"
      />
      <path
        d="M37.9 7.2h-2.1c-.7 0-1.1.2-1.4.8l-4 8.8h2.9l.6-1.5h3.5l.3 1.5h2.6l-2.4-9.6zm-3.2 6.2l1.4-3.7.8 3.7h-2.2z"
        fill="#1a1f71"
      />
      <path
        d="M15.1 7.2l-2.7 6.6-.3-1.4c-.5-1.6-2.1-3.4-3.8-4.3l2.5 8.7h3l4.4-9.6h-3.1z"
        fill="#1a1f71"
      />
      <path
        d="M9.8 7.2H5.2l-.1.3c3.5.9 5.9 2.9 6.8 5.4l-1-4.8c-.1-.6-.6-.9-1.1-.9z"
        fill="#f7b600"
      />
    </svg>
    <svg v-else viewBox="0 0 48 28" width="34" height="20" aria-hidden="true" class="brand-logo">
      <circle cx="19" cy="14" r="10" fill="#eb001b" />
      <circle cx="29" cy="14" r="10" fill="#f79e1b" />
      <path d="M24 6.2a10 10 0 0 0 0 15.6 10 10 0 0 0 0-15.6z" fill="#ff5f00" />
    </svg>
    <span>{{ brand === 'visa' ? 'Visa' : 'Mastercard' }}</span>
  </span>
</template>
