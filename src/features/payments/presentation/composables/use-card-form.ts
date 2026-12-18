import { computed, ref, watch, type Ref } from 'vue';

import { tokenizeCard, type CardError } from '../../application/tokenize-card';
import {
  cardBrand,
  cardBrandHint,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isCardComplete,
  type CardBrand,
} from '../../domain/card';
import type { CardTokenizer, CardTokens } from '../../domain/card-tokenizer';

export interface TokenizedCard extends CardTokens {
  brand: CardBrand;
}

const ERROR_KEYS: Record<CardError, string> = {
  INVALID_CARD: 'cardInvalid',
  GATEWAY_NOT_CONFIGURED: 'gatewayMissing',
  PAYMENT_ERROR: 'paymentError',
};

export function cardErrorKey(error: CardError): string {
  return ERROR_KEYS[error];
}

function formatted(field: Ref<string>, format: (value: string) => string) {
  watch(
    field,
    (value) => {
      const next = format(value);
      if (next !== value) field.value = next;
    },
    { flush: 'sync' },
  );
}

export function useCardForm(tokenizer: CardTokenizer, clock: () => Date = () => new Date()) {
  const number = ref('');
  const expiry = ref('');
  const cvv = ref('');
  const holder = ref('');
  const tokenizing = ref(false);
  const error = ref<CardError | null>(null);
  const draft = () => ({
    number: number.value,
    expiry: expiry.value,
    cvv: cvv.value,
    holder: holder.value,
  });

  formatted(number, formatCardNumber);
  formatted(expiry, formatExpiry);
  formatted(cvv, (value) => digitsOnly(value).slice(0, 4));

  const brand = computed(() => cardBrand(number.value));
  const brandHint = computed(() => cardBrandHint(number.value));
  const numberInvalid = computed(() => digitsOnly(number.value).length >= 13 && !brand.value);
  const complete = computed(() => isCardComplete(draft(), clock()));

  function clear() {
    number.value = '';
    expiry.value = '';
    cvv.value = '';
    holder.value = '';
    error.value = null;
  }

  async function submit(): Promise<TokenizedCard | null> {
    const current = brand.value;
    if (tokenizing.value || !current) return null;
    tokenizing.value = true;
    error.value = null;
    const result = await tokenizeCard(tokenizer, draft(), clock());
    tokenizing.value = false;
    if (!result.ok) {
      error.value = result.error;
      return null;
    }
    clear();
    return { brand: current, ...result.value };
  }

  return {
    number,
    expiry,
    cvv,
    holder,
    brand,
    brandHint,
    numberInvalid,
    complete,
    tokenizing,
    error,
    submit,
    clear,
  };
}
