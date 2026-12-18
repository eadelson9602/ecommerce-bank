import { Result } from '@/shared/domain/result';

import type { CardTokens } from '../domain/card-tokenizer';
import type { PayFailure, PaymentView } from '../domain/payment';
import type { PaymentGateway } from '../domain/payment.gateway';

const LOOKS_LIKE_CARD_NUMBER = /^\d{13,19}$/;

// Al API solo viaja el token de la pasarela. Si algo con forma de número de tarjeta llegara
// hasta aquí, se corta antes de salir del navegador.
export async function chargeCheckout(
  gateway: PaymentGateway,
  tokens: CardTokens,
  idempotencyKey: string,
): Promise<Result<PaymentView, PayFailure>> {
  const { cardToken, acceptanceToken } = tokens;
  if (!cardToken || !acceptanceToken || LOOKS_LIKE_CARD_NUMBER.test(cardToken)) {
    return Result.fail('PAYMENT_ERROR');
  }
  return gateway.charge(tokens, idempotencyKey);
}
