import { describe, expect, it } from '@jest/globals';

import { cart } from '@test/fake-cart-gateway';

import {
  SHIPPING_LABEL_KEYS,
  SHIPPING_METHODS,
  defaultShippingMethod,
  deliveryRequest,
} from './delivery';

const withAddress = cart({ addressLine: 'Calle 1', city: 'Cali', region: 'Valle' });

describe('entrega', () => {
  it('ofrece las tres modalidades, cada una con su texto', () => {
    expect(SHIPPING_METHODS.map((method) => SHIPPING_LABEL_KEYS[method])).toEqual([
      'shippingUrbanFee',
      'shippingNationalFee',
      'shippingExpressFee',
    ]);
  });

  it('propone urbano salvo que la sesión ya tenga otra modalidad', () => {
    expect(defaultShippingMethod(cart())).toBe('URBAN');
    expect(defaultShippingMethod(cart({ shippingMethod: 'EXPRESS' }))).toBe('EXPRESS');
  });

  it('arma la solicitud con la dirección guardada', () => {
    expect(deliveryRequest(withAddress, 'NATIONAL')).toEqual({
      shippingMethod: 'NATIONAL',
      addressLine: 'Calle 1',
      city: 'Cali',
      region: 'Valle',
    });
    expect(deliveryRequest({ ...withAddress, region: null }, 'URBAN')).toBeNull();
  });
});
