<script setup lang="ts">
import Button from 'primevue/button';
import { onBeforeUnmount, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
  visible: boolean;
  title: string;
  subtitle?: string;
  closable?: boolean;
}>();

const emit = defineEmits<{ 'update:visible': [value: boolean] }>();
const { t } = useI18n();

function requestClose() {
  if (props.closable === false) return;
  emit('update:visible', false);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.visible) requestClose();
}

watch(
  () => props.visible,
  (open) => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) window.addEventListener('keydown', onKeydown);
    else window.removeEventListener('keydown', onKeydown);
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.body.style.overflow = '';
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="backdrop-sheet">
      <div class="backdrop-sheet__scrim" aria-hidden="true" @click="requestClose" />
      <section class="backdrop-sheet__surface" role="dialog" aria-modal="true" :aria-label="title">
        <header class="backdrop-sheet__back">
          <div class="backdrop-sheet__context">
            <p v-if="subtitle" class="backdrop-sheet__eyebrow">{{ subtitle }}</p>
            <h2 class="backdrop-sheet__title">{{ title }}</h2>
          </div>
          <Button
            v-if="closable !== false"
            type="button"
            icon="pi pi-times"
            text
            rounded
            :aria-label="t('cancel')"
            class="backdrop-sheet__close"
            @click="requestClose"
          />
        </header>
        <div class="backdrop-sheet__front">
          <span class="backdrop-sheet__handle" aria-hidden="true" />
          <div class="backdrop-sheet__body">
            <slot />
          </div>
          <footer class="backdrop-sheet__footer">
            <slot name="footer" />
          </footer>
        </div>
      </section>
    </div>
  </Teleport>
</template>
