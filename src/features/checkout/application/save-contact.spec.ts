import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { fakeCartGateway } from '@test/fake-cart-gateway';

import { saveContact } from './save-contact';

const contact = {
  email: ' Ada@Example.com ',
  addressLine: 'Calle 10 # 20-30',
  city: 'Bogotá',
  region: 'Cundinamarca',
};

describe('saveContact', () => {
  it('guarda el contacto ya normalizado', async () => {
    const { gateway, calls } = fakeCartGateway();

    const result = await saveContact(gateway, contact);

    expect(result.ok).toBe(true);
    expect(calls).toEqual(['contact ada@example.com']);
  });

  it('no llama al API con datos incompletos', async () => {
    const { gateway, calls } = fakeCartGateway();

    await expect(saveContact(gateway, { ...contact, city: '  ' })).resolves.toEqual(
      Result.fail('INVALID_CONTACT'),
    );
    expect(calls).toEqual([]);
  });

  it('propaga el rechazo del API', async () => {
    const { gateway } = fakeCartGateway({ saveContact: [Result.fail('NO_SESSION')] });

    await expect(saveContact(gateway, contact)).resolves.toEqual(Result.fail('NO_SESSION'));
  });
});
