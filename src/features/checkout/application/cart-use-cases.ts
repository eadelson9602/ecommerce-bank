import { Result } from '@/shared/domain/result';

import { isValidQuantity, type CheckoutCart } from '../domain/cart';
import type { CartError, CartGateway } from '../domain/cart.gateway';

export type CartChangeError = CartError | 'INVALID_QUANTITY';

export interface LineInput {
  productId: string;
  quantity: number;
}

export function loadCart(gateway: CartGateway) {
  return gateway.current();
}

// Sin carrito se abre la sesión primero. Si la cookie venció entre tanto, se abre otra y se reintenta.
export async function addToCart(
  gateway: CartGateway,
  input: LineInput,
  hasCart: boolean,
): Promise<Result<CheckoutCart, CartChangeError>> {
  if (!isValidQuantity(input.quantity)) return Result.fail('INVALID_QUANTITY');
  if (!hasCart) {
    const opened = await gateway.open();
    if (!opened.ok) return opened;
  }
  const added = await gateway.addLine(input.productId, input.quantity);
  if (added.ok || added.error !== 'NO_SESSION' || !hasCart) return added;
  const reopened = await gateway.open();
  if (!reopened.ok) return reopened;
  return gateway.addLine(input.productId, input.quantity);
}

export async function changeQuantity(
  gateway: CartGateway,
  input: LineInput,
): Promise<Result<CheckoutCart, CartChangeError>> {
  if (!isValidQuantity(input.quantity)) return Result.fail('INVALID_QUANTITY');
  return gateway.changeLine(input.productId, input.quantity);
}

export function removeLine(gateway: CartGateway, productId: string) {
  return gateway.removeLine(productId);
}
