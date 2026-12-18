import type { Result } from '@/shared/domain/result';

import type { CheckoutCart } from './cart';
import type { CheckoutContact } from './contact';
import type { DeliveryQuote, DeliveryRequest } from './delivery';
import type { CheckoutTransaction } from './transaction';

// NO_SESSION: la cookie no apunta a una sesión viva. REJECTED: el API rechazó los datos.
export type CartError = 'NO_SESSION' | 'REJECTED' | 'UNAVAILABLE';

export interface CartGateway {
  current(): Promise<Result<CheckoutCart | null, CartError>>;
  latestPayment(): Promise<Result<CheckoutTransaction | null, CartError>>;
  open(): Promise<Result<CheckoutCart, CartError>>;
  addLine(productId: string, quantity: number): Promise<Result<CheckoutCart, CartError>>;
  changeLine(productId: string, quantity: number): Promise<Result<CheckoutCart, CartError>>;
  removeLine(productId: string): Promise<Result<CheckoutCart, CartError>>;
  saveContact(contact: CheckoutContact): Promise<Result<CheckoutCart, CartError>>;
  saveDelivery(request: DeliveryRequest): Promise<Result<DeliveryQuote, CartError>>;
}
