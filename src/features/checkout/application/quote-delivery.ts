import { Result } from '@/shared/domain/result';

import type { CheckoutCart, ShippingMethod } from '../domain/cart';
import type { CartError, CartGateway } from '../domain/cart.gateway';
import { deliveryRequest, type DeliveryQuote } from '../domain/delivery';

export type QuoteError = CartError | 'NO_ADDRESS';

export async function quoteDelivery(
  gateway: CartGateway,
  cart: CheckoutCart,
  shippingMethod: ShippingMethod,
): Promise<Result<DeliveryQuote, QuoteError>> {
  const request = deliveryRequest(cart, shippingMethod);
  if (!request) return Result.fail('NO_ADDRESS');
  return gateway.saveDelivery(request);
}
