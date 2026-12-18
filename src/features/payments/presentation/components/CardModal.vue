<script setup lang="ts">
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import FloatLabel from 'primevue/floatlabel';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import { useI18n } from 'vue-i18n';

import { useCardTokenizer } from '../composables/payment-ports';
import { cardErrorKey, useCardForm, type TokenizedCard } from '../composables/use-card-form';
import CardBrandLogo from './CardBrandLogo.vue';

const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ ready: [card: TokenizedCard] }>();

const { t } = useI18n();
const form = useCardForm(useCardTokenizer());
const { number, expiry, cvv, holder, brandHint, numberInvalid, complete, tokenizing, error } = form;

async function confirm() {
  const card = await form.submit();
  if (!card) return;
  emit('ready', card);
  open.value = false;
}

// Al cerrar se borra lo escrito: la tarjeta no queda en memoria esperando.
function onVisible(value: boolean) {
  if (tokenizing.value) return;
  if (!value) form.clear();
  open.value = value;
}
</script>

<template>
  <Dialog
    :visible="open"
    modal
    :draggable="false"
    :dismissable-mask="!tokenizing"
    :closable="!tokenizing"
    block-scroll
    :header="t('cardTitle')"
    @update:visible="onVisible"
  >
    <form id="card-form" class="form-stack" @submit.prevent="confirm">
      <FloatLabel variant="on">
        <InputText
          id="card-number"
          v-model="number"
          inputmode="numeric"
          autocomplete="off"
          maxlength="23"
          fluid
          :invalid="numberInvalid"
          :disabled="tokenizing"
        />
        <label for="card-number">{{ t('cardNumber') }}</label>
      </FloatLabel>
      <div v-if="brandHint && !numberInvalid" class="quote-sheet__brand">
        <CardBrandLogo :brand="brandHint" />
      </div>
      <FloatLabel variant="on">
        <InputText
          id="card-expiry"
          v-model="expiry"
          inputmode="numeric"
          autocomplete="cc-exp"
          maxlength="5"
          fluid
          :disabled="tokenizing"
        />
        <label for="card-expiry">{{ t('expiry') }}</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <InputText
          id="card-cvv"
          v-model="cvv"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          maxlength="4"
          fluid
          :disabled="tokenizing"
        />
        <label for="card-cvv">{{ t('cvv') }}</label>
      </FloatLabel>
      <FloatLabel variant="on">
        <InputText
          id="card-name"
          v-model="holder"
          autocomplete="off"
          maxlength="80"
          fluid
          :disabled="tokenizing"
        />
        <label for="card-name">{{ t('cardName') }}</label>
      </FloatLabel>
      <Message v-if="numberInvalid" severity="error" :closable="false">
        {{ t('cardInvalid') }}
      </Message>
      <Message v-if="tokenizing" severity="info" :closable="false">{{ t('cardBusy') }}</Message>
      <Message v-if="error" severity="error" :closable="false">
        {{ t(cardErrorKey(error)) }}
      </Message>
    </form>
    <template #footer>
      <Button
        type="button"
        :label="t('cancel')"
        severity="secondary"
        text
        :disabled="tokenizing"
        @click="onVisible(false)"
      />
      <Button
        type="submit"
        form="card-form"
        :label="t('seeSummary')"
        :disabled="!complete || tokenizing"
        :loading="tokenizing"
      />
    </template>
  </Dialog>
</template>
