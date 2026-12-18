import type { CheckoutCart, ShippingMethod } from './cart';

export interface DeliveryQuote {
  productSubtotalInCents: number;
  baseFeeInCents: number;
  shippingInCents: number;
  totalInCents: number;
}

export interface DeliveryRequest {
  shippingMethod: ShippingMethod;
  addressLine: string;
  city: string;
  region: string;
}

export const SHIPPING_METHODS: readonly ShippingMethod[] = ['URBAN', 'NATIONAL', 'EXPRESS'];

export const SHIPPING_LABEL_KEYS: Record<ShippingMethod, string> = {
  URBAN: 'shippingUrbanFee',
  NATIONAL: 'shippingNationalFee',
  EXPRESS: 'shippingExpressFee',
};

export function defaultShippingMethod(cart: Pick<CheckoutCart, 'shippingMethod'>): ShippingMethod {
  return cart.shippingMethod ?? 'URBAN';
}

// La entrega sale de la dirección ya guardada con el contacto; sin ella no hay cotización.
export function deliveryRequest(
  cart: CheckoutCart,
  shippingMethod: ShippingMethod,
): DeliveryRequest | null {
  const { addressLine, city, region } = cart;
  if (!addressLine || !city || !region) return null;
  return { shippingMethod, addressLine, city, region };
}
