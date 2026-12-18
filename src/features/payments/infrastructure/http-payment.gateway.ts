import { Result } from '@/shared/domain/result';
import { apiJson, apiStatus } from '@/shared/infrastructure/http/api-client';

import type { PayFailure, PaymentView } from '../domain/payment';
import type { PaymentGateway } from '../domain/payment.gateway';

export function payFailure(status: number | undefined): PayFailure {
  if (status === 409) return 'OUT_OF_STOCK';
  if (status === 503) return 'GATEWAY_NOT_CONFIGURED';
  return 'PAYMENT_ERROR';
}

export function createHttpPaymentGateway(apiBase: string): PaymentGateway {
  async function call(path: string, init?: RequestInit): Promise<Result<PaymentView, PayFailure>> {
    try {
      return Result.ok(await apiJson<PaymentView>(apiBase, path, init));
    } catch (error) {
      return Result.fail(payFailure(apiStatus(error)));
    }
  }

  return {
    charge: ({ cardToken, acceptanceToken }, idempotencyKey) =>
      call('/api/checkout-sessions/current/payments', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ cardToken, acceptanceToken }),
      }),
    status: (reference) => call(`/api/transactions/${encodeURIComponent(reference)}`),
  };
}
