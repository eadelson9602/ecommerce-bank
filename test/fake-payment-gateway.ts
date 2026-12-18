import type { PaymentGateway, PaymentView } from '@/features/payments';
import { Result } from '@/shared/domain/result';

type Reply = Awaited<ReturnType<PaymentGateway['charge']>>;

export function paymentView(overrides: Partial<PaymentView> = {}): PaymentView {
  return {
    reference: 'ref-1',
    status: 'PENDING',
    amountInCents: 3_130_000,
    threeDsHtml: null,
    trackingToken: 'track-1',
    ...overrides,
  };
}

// Responde en orden lo que se le cargue; sin respuestas cargadas, el cobro queda pendiente.
export function fakePaymentGateway(replies: { charge?: Reply[]; status?: Reply[] } = {}) {
  const calls: string[] = [];
  const gateway: PaymentGateway = {
    charge: (tokens, key) => {
      calls.push(`charge ${tokens.cardToken} ${key}`);
      return Promise.resolve(replies.charge?.shift() ?? Result.ok(paymentView()));
    },
    status: (reference) => {
      calls.push(`status ${reference}`);
      return Promise.resolve(replies.status?.shift() ?? Result.ok(paymentView()));
    },
  };
  return { gateway, calls };
}
