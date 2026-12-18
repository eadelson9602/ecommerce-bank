import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';
import { cart, fakeCartGateway } from '@test/fake-cart-gateway';

import { addToCart, changeQuantity, loadCart, removeLine } from './cart-use-cases';

describe('addToCart', () => {
  it('abre la sesión antes de la primera línea', async () => {
    const { gateway, calls } = fakeCartGateway();

    await addToCart(gateway, { productId: 'p1', quantity: 2 }, false);

    expect(calls).toEqual(['open', 'add p1 2']);
  });

  it('usa la sesión existente sin abrir otra', async () => {
    const { gateway, calls } = fakeCartGateway();

    await expect(addToCart(gateway, { productId: 'p1', quantity: 1 }, true)).resolves.toEqual(
      Result.ok(cart()),
    );
    expect(calls).toEqual(['add p1 1']);
  });

  it('reabre la sesión vencida y reintenta una vez', async () => {
    const { gateway, calls } = fakeCartGateway({ addLine: [Result.fail('NO_SESSION')] });

    const result = await addToCart(gateway, { productId: 'p1', quantity: 1 }, true);

    expect(result.ok).toBe(true);
    expect(calls).toEqual(['add p1 1', 'open', 'add p1 1']);
  });

  it('no reintenta lo que el API rechazó ni una sesión recién abierta', async () => {
    const rejected = fakeCartGateway({ addLine: [Result.fail('REJECTED')] });
    const fresh = fakeCartGateway({ addLine: [Result.fail('NO_SESSION')] });

    await expect(
      addToCart(rejected.gateway, { productId: 'p1', quantity: 1 }, true),
    ).resolves.toEqual(Result.fail('REJECTED'));
    await expect(
      addToCart(fresh.gateway, { productId: 'p1', quantity: 1 }, false),
    ).resolves.toEqual(Result.fail('NO_SESSION'));
    expect(rejected.calls).toEqual(['add p1 1']);
    expect(fresh.calls).toEqual(['open', 'add p1 1']);
  });

  it('corta si no puede abrir la sesión', async () => {
    const first = fakeCartGateway({ open: [Result.fail('UNAVAILABLE')] });
    const retry = fakeCartGateway({
      addLine: [Result.fail('NO_SESSION')],
      open: [Result.fail('UNAVAILABLE')],
    });

    await expect(
      addToCart(first.gateway, { productId: 'p1', quantity: 1 }, false),
    ).resolves.toEqual(Result.fail('UNAVAILABLE'));
    await expect(addToCart(retry.gateway, { productId: 'p1', quantity: 1 }, true)).resolves.toEqual(
      Result.fail('UNAVAILABLE'),
    );
    expect(first.calls).toEqual(['open']);
  });

  it('rechaza cantidades fuera de 1 a 10 sin llamar al API', async () => {
    const { gateway, calls } = fakeCartGateway();

    for (const quantity of [0, 11, 1.5]) {
      await expect(addToCart(gateway, { productId: 'p1', quantity }, true)).resolves.toEqual(
        Result.fail('INVALID_QUANTITY'),
      );
    }
    expect(calls).toEqual([]);
  });
});

describe('changeQuantity, removeLine y loadCart', () => {
  it('cambia la cantidad dentro del rango y valida el límite', async () => {
    const { gateway, calls } = fakeCartGateway();

    await changeQuantity(gateway, { productId: 'p1', quantity: 10 });
    await expect(changeQuantity(gateway, { productId: 'p1', quantity: 11 })).resolves.toEqual(
      Result.fail('INVALID_QUANTITY'),
    );
    expect(calls).toEqual(['change p1 10']);
  });

  it('quita la línea y lee el carrito actual', async () => {
    const { gateway, calls } = fakeCartGateway();

    await removeLine(gateway, 'p1');
    await expect(loadCart(gateway)).resolves.toEqual(Result.ok(null));
    expect(calls).toEqual(['remove p1', 'current']);
  });
});
