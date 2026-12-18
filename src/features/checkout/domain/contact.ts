import type { CheckoutCart } from './cart';

export interface CheckoutContact {
  email: string;
  addressLine: string;
  city: string;
  region: string;
}

export type FormPhase = 'contact' | 'delivery';
export type CheckoutPhase = FormPhase | 'card' | 'summary';

// Mismos límites que valida el API; así el formulario no manda datos que van a volver con 400.
const MAX_LENGTH: Record<keyof CheckoutContact, number> = {
  email: 254,
  addressLine: 120,
  city: 80,
  region: 80,
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emptyContact(): CheckoutContact {
  return { email: '', addressLine: '', city: '', region: '' };
}

export function contactFromCart(cart: CheckoutCart): CheckoutContact {
  return {
    email: cart.guestEmail ?? '',
    addressLine: cart.addressLine ?? '',
    city: cart.city ?? '',
    region: cart.region ?? '',
  };
}

export function normalizeContact(contact: CheckoutContact): CheckoutContact {
  return {
    email: contact.email.trim().toLowerCase(),
    addressLine: contact.addressLine.trim(),
    city: contact.city.trim(),
    region: contact.region.trim(),
  };
}

export function isContactValid(contact: CheckoutContact): boolean {
  const fields = Object.keys(MAX_LENGTH) as (keyof CheckoutContact)[];
  return (
    EMAIL.test(contact.email) &&
    fields.every((field) => contact[field].length > 0 && contact[field].length <= MAX_LENGTH[field])
  );
}

export function hasContact(cart: CheckoutCart | null): boolean {
  return cart !== null && isContactValid(contactFromCart(cart));
}

// Al volver al checkout con los datos ya guardados se salta directo a la entrega.
export function initialPhase(cart: CheckoutCart | null): FormPhase {
  return hasContact(cart) ? 'delivery' : 'contact';
}

// Con la tarjeta o el resumen abiertos no se vuelve atrás: el cobro puede estar en curso.
export function canLeavePhase(phase: CheckoutPhase): boolean {
  return phase === 'contact' || phase === 'delivery';
}
