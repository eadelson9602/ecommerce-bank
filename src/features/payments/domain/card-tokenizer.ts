import type { Result } from '@/shared/domain/result';

import type { CardDraft } from './card';

export interface CardTokens {
  cardToken: string;
  acceptanceToken: string;
}

// GATEWAY_NOT_CONFIGURED: el API no tiene llaves de la pasarela. PAYMENT_ERROR: la pasarela
// rechazó la tarjeta o no respondió.
export type TokenizeError = 'GATEWAY_NOT_CONFIGURED' | 'PAYMENT_ERROR';

export interface CardTokenizer {
  tokenize(card: CardDraft): Promise<Result<CardTokens, TokenizeError>>;
}
