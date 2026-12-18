import { inject, type InjectionKey } from 'vue';

import type { CardTokenizer } from '../../domain/card-tokenizer';

// El tokenizador se entrega por provide/inject y no por el store: así los datos de la tarjeta
// nunca pasan por Vuex.
export const CARD_TOKENIZER: InjectionKey<CardTokenizer> = Symbol('card-tokenizer');

export function useCardTokenizer(): CardTokenizer {
  const tokenizer = inject(CARD_TOKENIZER, null);
  if (!tokenizer) throw new Error('Falta proveer CARD_TOKENIZER en la app');
  return tokenizer;
}
