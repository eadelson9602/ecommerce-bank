import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { cart, fakeCartGateway, quote } from '@test/fake-cart-gateway';

import { quoteDelivery } from './quote-delivery';

describe('quoteDelivery', () => {
  it('cotiza la modalidad elegida con la dirección de la sesión', async () => {
    const { gateway, calls } = fakeCartGateway();
    const saved = cart({ addressLine: 'Calle 1', city: 'Cali', region: 'Valle' });

    await expect(quoteDelivery(gateway, saved, 'EXPRESS')).resolves.toEqual(Result.ok(quote()));
    expect(calls).toEqual(['delivery EXPRESS Calle 1']);
  });

  it('no llama al API si falta la dirección', async () => {
    const { gateway, calls } = fakeCartGateway();

    await expect(quoteDelivery(gateway, cart(), 'URBAN')).resolves.toEqual(
      Result.fail('NO_ADDRESS'),
    );
    expect(calls).toEqual([]);
  });
});
