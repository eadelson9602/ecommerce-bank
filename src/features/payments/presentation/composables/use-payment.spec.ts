import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { effectScope } from 'vue';

import { Result } from '@/shared/domain/result';
import { fakePaymentGateway, paymentView } from '@test/fake-payment-gateway';

import type { PaymentView } from '../../domain/payment';
import { usePayment } from './use-payment';

const tokens = { cardToken: 'tok_1', acceptanceToken: 'acc_1' };
const approved = paymentView({ status: 'APPROVED' });

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

function setup(replies: Parameters<typeof fakePaymentGateway>[0] = {}) {
  const fake = fakePaymentGateway(replies);
  const approvals: PaymentView[] = [];
  const changes: PaymentView[] = [];
  const payment = usePayment(fake.gateway, {
    newKey: () => 'key-12345',
    intervalMs: 1000,
    onPaymentChange: (view) => changes.push(view),
    onApproved: (view) => approvals.push(view),
  });
  return { ...fake, approvals, changes, payment };
}

describe('usePayment', () => {
  it('cobra y avisa cuando sale aprobado de una vez', async () => {
    const { payment, calls, approvals, changes } = setup({ charge: [Result.ok(approved)] });

    await payment.pay(tokens);

    expect(calls).toEqual(['charge tok_1 key-12345']);
    expect(payment.payment.value).toEqual(approved);
    expect(payment.busy.value).toBe(false);
    expect(approvals).toEqual([approved]);
    expect(changes).toEqual([approved]);
  });

  it('consulta el estado mientras está pendiente y deja de hacerlo al cerrarse', async () => {
    const { payment, calls, approvals } = setup({
      status: [Result.ok(paymentView()), Result.ok(approved)],
    });

    await payment.pay(tokens);
    expect(payment.busy.value).toBe(true);

    await jest.advanceTimersByTimeAsync(1000);
    expect(payment.payment.value?.status).toBe('PENDING');
    await jest.advanceTimersByTimeAsync(1000);
    await jest.advanceTimersByTimeAsync(5000);

    expect(calls).toEqual(['charge tok_1 key-12345', 'status ref-1', 'status ref-1']);
    expect(approvals).toEqual([approved]);
    expect(payment.busy.value).toBe(false);
  });

  it('rehidrata un pago pendiente tras F5 y reanuda la consulta hasta cerrarlo', async () => {
    const { payment, calls, approvals } = setup({
      status: [Result.ok(approved)],
    });

    payment.hydrate({ reference: 'ref-1', status: 'PENDING', amountInCents: 2_840_000 });
    payment.hydrate({ reference: 'ref-1', status: 'PENDING', amountInCents: 2_840_000 });
    expect(payment.busy.value).toBe(true);

    await jest.advanceTimersByTimeAsync(1000);
    expect(calls).toEqual(['status ref-1']);
    expect(approvals).toEqual([approved]);
    expect(payment.busy.value).toBe(false);
  });

  it('mantiene el token de seguimiento aunque la consulta lo traiga vacío', async () => {
    const { payment } = setup({
      status: [Result.ok(paymentView({ status: 'APPROVED', trackingToken: null }))],
    });

    await payment.pay(tokens);
    await jest.advanceTimersByTimeAsync(1000);

    expect(payment.payment.value).toEqual(approved);
  });

  it('no avisa aprobación de un rechazo', async () => {
    const declined = paymentView({ status: 'DECLINED' });
    const { payment, approvals } = setup({ charge: [Result.ok(declined)] });

    await payment.pay(tokens);

    expect(payment.payment.value).toEqual(declined);
    expect(approvals).toEqual([]);
  });

  it('muestra la falla del cobro sin crear un pago', async () => {
    const { payment } = setup({ charge: [Result.fail('OUT_OF_STOCK')] });

    await payment.pay(tokens);

    expect(payment.payment.value).toBeNull();
    expect(payment.failure.value).toBe('OUT_OF_STOCK');
    expect(payment.charging.value).toBe(false);
  });

  it('no cobra dos veces mientras hay un cobro en curso', async () => {
    const { payment, calls } = setup();

    await payment.pay(tokens);
    await payment.pay(tokens);

    expect(calls).toEqual(['charge tok_1 key-12345']);
  });
});

describe('usePayment resiliencia de red y ciclo de vida', () => {
  it('tolera consultas fallidas sueltas y se rinde tras varias seguidas', async () => {
    const miss = Result.fail('PAYMENT_ERROR' as const);
    const { payment, calls } = setup({
      status: [miss, Result.ok(paymentView()), miss, miss, miss],
    });

    await payment.pay(tokens);
    await jest.advanceTimersByTimeAsync(2000);
    expect(payment.failure.value).toBeNull();
    await jest.advanceTimersByTimeAsync(3000);
    await jest.advanceTimersByTimeAsync(5000);

    expect(payment.failure.value).toBe('PAYMENT_ERROR');
    expect(calls).toHaveLength(6);
  });

  it('ignora una consulta si otra sigue en vuelo o no hay cobro', async () => {
    const { payment, calls } = setup();

    await payment.refresh();
    expect(calls).toEqual([]);

    await payment.pay(tokens);
    await Promise.all([payment.refresh(), payment.refresh()]);
    expect(calls).toEqual(['charge tok_1 key-12345', 'status ref-1']);
  });

  it('reset limpia el cobro y detiene la consulta', async () => {
    const { payment, calls } = setup();

    await payment.pay(tokens);
    payment.reset();
    await jest.advanceTimersByTimeAsync(5000);

    expect(payment.payment.value).toBeNull();
    expect(calls).toEqual(['charge tok_1 key-12345']);
  });

  it('deja de consultar cuando se desmonta el componente', async () => {
    const fake = fakePaymentGateway();
    const scope = effectScope();
    const payment = scope.run(() => usePayment(fake.gateway, { intervalMs: 1000 }))!;

    await payment.pay(tokens);
    scope.stop();
    await jest.advanceTimersByTimeAsync(5000);

    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toMatch(/^charge tok_1 [0-9a-f-]{36}$/);
  });
});
