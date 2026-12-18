import { Result } from '@/shared/domain/result';
import { apiJson, apiStatus } from '@/shared/infrastructure/http/api-client';

import type { CheckoutCart } from '../domain/cart';
import type { CartError, CartGateway } from '../domain/cart.gateway';
import type { DeliveryQuote } from '../domain/delivery';
import type { CheckoutTransaction } from '../domain/transaction';

const SESSIONS = '/api/checkout-sessions';
const LINES = `${SESSIONS}/current/lines`;

export function cartError(error: unknown): CartError {
  const status = apiStatus(error);
  if (status === 404 && mentionsCheckout(error)) return 'NO_SESSION';
  if (status !== undefined && status >= 400 && status < 500) return 'REJECTED';
  return 'UNAVAILABLE';
}

export function createHttpCartGateway(apiBase: string): CartGateway {
  async function call<T = CheckoutCart>(
    path: string,
    init?: RequestInit,
  ): Promise<Result<T, CartError>> {
    try {
      return Result.ok(await apiJson<T>(apiBase, path, init));
    } catch (error) {
      return Result.fail(cartError(error));
    }
  }

  return {
    async current() {
      const result = await call(`${SESSIONS}/current`);
      if (!result.ok && result.error === 'NO_SESSION') return Result.ok(null);
      return result;
    },
    async latestPayment() {
      const result = await call<{ payment: CheckoutTransaction | null }>(
        `${SESSIONS}/current/payment`,
      );
      if (!result.ok && result.error === 'NO_SESSION') return Result.ok(null);
      if (!result.ok) return result;
      return Result.ok(result.value.payment);
    },
    open: () => call(SESSIONS, { method: 'POST' }),
    addLine: (productId, quantity) =>
      call(LINES, { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
    changeLine: (productId, quantity) =>
      call(`${LINES}/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }),
    removeLine: (productId) =>
      call(`${LINES}/${encodeURIComponent(productId)}`, { method: 'DELETE' }),
    saveContact: (contact) =>
      call(`${SESSIONS}/current/contact`, { method: 'PUT', body: JSON.stringify(contact) }),
    saveDelivery: (request) =>
      call<DeliveryQuote>(`${SESSIONS}/current/delivery`, {
        method: 'PUT',
        body: JSON.stringify(request),
      }),
  };
}

function mentionsCheckout(error: unknown): boolean {
  const payload = error && typeof error === 'object' && 'payload' in error ? error.payload : null;
  const message =
    payload && typeof payload === 'object' && 'message' in payload ? String(payload.message) : '';
  return message.toLowerCase().includes('checkout');
}
