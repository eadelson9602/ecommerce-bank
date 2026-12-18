import type { Result } from '@/shared/domain/result';

import type { CardTokens } from './card-tokenizer';
import type { PayFailure, PaymentView } from './payment';

export interface PaymentGateway {
  // La clave de idempotencia evita un segundo cobro si la misma petición se reenvía.
  charge(tokens: CardTokens, idempotencyKey: string): Promise<Result<PaymentView, PayFailure>>;
  status(reference: string): Promise<Result<PaymentView, PayFailure>>;
}
