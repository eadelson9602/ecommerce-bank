import type { CatalogImage } from '@/features/catalog';

export const MIN_UNITS = 1;
export const MAX_UNITS = 10;

export type ShippingMethod = 'URBAN' | 'NATIONAL' | 'EXPRESS';

export interface CheckoutLine {
  productId: string;
  name: string;
  unitPriceInCents: number;
  quantity: number;
  availableUnits: number;
  image: CatalogImage;
}

export interface CheckoutCart {
  id: string;
  lines: CheckoutLine[];
  productSubtotalInCents: number;
  guestEmail: string | null;
  addressLine: string | null;
  city: string | null;
  region: string | null;
  shippingMethod: ShippingMethod | null;
}

export function isValidQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= MIN_UNITS && quantity <= MAX_UNITS;
}

export function unitCount(cart: Pick<CheckoutCart, 'lines'> | null): number {
  return (cart?.lines ?? []).reduce((sum, line) => sum + line.quantity, 0);
}

export function lineTotalInCents(line: Pick<CheckoutLine, 'unitPriceInCents' | 'quantity'>) {
  return line.unitPriceInCents * line.quantity;
}
