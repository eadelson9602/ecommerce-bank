import { describe, expect, it } from '@jest/globals';

import { cart } from '@test/fake-cart-gateway';

import {
  canLeavePhase,
  contactFromCart,
  emptyContact,
  hasContact,
  initialPhase,
  isContactValid,
  normalizeContact,
} from './contact';

const contact = {
  email: 'ada@example.com',
  addressLine: 'Calle 10 # 20-30',
  city: 'Bogotá',
  region: 'Cundinamarca',
};
const saved = cart({
  guestEmail: contact.email,
  addressLine: contact.addressLine,
  city: contact.city,
  region: contact.region,
});

describe('contacto del comprador', () => {
  it('limpia espacios y pasa el correo a minúsculas', () => {
    expect(
      normalizeContact({
        email: '  Ada@Example.COM ',
        addressLine: ' Calle 10 ',
        city: ' Bogotá',
        region: 'Cundinamarca ',
      }),
    ).toEqual({ ...contact, addressLine: 'Calle 10' });
  });

  it('exige correo válido y todos los campos dentro del límite del API', () => {
    expect(isContactValid(contact)).toBe(true);
    expect(isContactValid(emptyContact())).toBe(false);
    expect(isContactValid({ ...contact, email: 'ada@example' })).toBe(false);
    expect(isContactValid({ ...contact, city: '' })).toBe(false);
    expect(isContactValid({ ...contact, addressLine: 'x'.repeat(121) })).toBe(false);
    expect(isContactValid({ ...contact, region: 'x'.repeat(80) })).toBe(true);
  });

  it('lee el contacto guardado en la sesión', () => {
    expect(contactFromCart(saved)).toEqual(contact);
    expect(contactFromCart(cart())).toEqual(emptyContact());
  });

  it('salta a la entrega solo si la sesión ya tiene el contacto completo', () => {
    expect(hasContact(null)).toBe(false);
    expect(initialPhase(cart())).toBe('contact');
    expect(initialPhase(cart({ guestEmail: contact.email }))).toBe('contact');
    expect(initialPhase(saved)).toBe('delivery');
  });

  it('bloquea volver atrás con el pago abierto', () => {
    expect(
      ['contact', 'delivery', 'card', 'summary'].map((p) => canLeavePhase(p as never)),
    ).toEqual([true, true, false, false]);
  });
});
