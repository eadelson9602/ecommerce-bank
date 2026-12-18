<script setup lang="ts">
import Button from 'primevue/button';
import FloatLabel from 'primevue/floatlabel';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import { useI18n } from 'vue-i18n';

import type { CheckoutContact } from '../../domain/contact';

defineProps<{ saving: boolean; failed: boolean }>();
const emit = defineEmits<{ submit: [] }>();
const contact = defineModel<CheckoutContact>({ required: true });

const { t } = useI18n();

interface ContactField {
  key: keyof CheckoutContact;
  label: string;
  type: 'email' | 'text';
  autocomplete: string;
  max: number;
}

const fields: ContactField[] = [
  { key: 'email', label: 'email', type: 'email', autocomplete: 'email', max: 254 },
  { key: 'addressLine', label: 'address', type: 'text', autocomplete: 'street-address', max: 120 },
  { key: 'city', label: 'city', type: 'text', autocomplete: 'address-level2', max: 80 },
  { key: 'region', label: 'region', type: 'text', autocomplete: 'address-level1', max: 80 },
];
</script>

<template>
  <form class="checkout-form" @submit.prevent="emit('submit')">
    <FloatLabel v-for="field in fields" :key="field.key" variant="on">
      <InputText
        :id="`checkout-${field.key}`"
        v-model="contact[field.key]"
        :type="field.type"
        :autocomplete="field.autocomplete"
        :maxlength="field.max"
        required
        fluid
        :disabled="saving"
      />
      <label :for="`checkout-${field.key}`">{{ t(field.label) }}</label>
    </FloatLabel>
    <Button type="submit" :label="t('guestContinue')" :loading="saving" :disabled="saving" />
    <Message v-if="failed" severity="error" :closable="false">
      {{ t('contactFailed') }}
    </Message>
  </form>
</template>
