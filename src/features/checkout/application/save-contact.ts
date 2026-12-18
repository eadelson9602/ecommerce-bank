import { Result } from '@/shared/domain/result';

import type { CheckoutCart } from '../domain/cart';
import type { CartError, CartGateway } from '../domain/cart.gateway';
import { isContactValid, normalizeContact, type CheckoutContact } from '../domain/contact';

export type ContactError = CartError | 'INVALID_CONTACT';

export async function saveContact(
  gateway: CartGateway,
  input: CheckoutContact,
): Promise<Result<CheckoutCart, ContactError>> {
  const contact = normalizeContact(input);
  if (!isContactValid(contact)) return Result.fail('INVALID_CONTACT');
  return gateway.saveContact(contact);
}
