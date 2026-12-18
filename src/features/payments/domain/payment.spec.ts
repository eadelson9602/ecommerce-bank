import { describe, expect, it } from '@jest/globals';

import {
  canPay,
  canRetry,
  failureMessageKey,
  isPaymentFinal,
  mergePaymentView,
  paymentStatusMessageKey,
  paymentStatusTone,
  type PaymentStatus,
} from './payment';

const statuses: PaymentStatus[] = ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'];
const payment = (status: PaymentStatus) => ({
  reference: 'ref-1',
  status,
  amountInCents: 3_130_000,
  threeDsHtml: null,
  trackingToken: null,
});

describe('pago', () => {
  it('solo el pendiente sigue abierto', () => {
    expect(statuses.map(isPaymentFinal)).toEqual([false, true, true, true, true]);
  });

  it('da un mensaje y un tono por estado', () => {
    expect(statuses.map(paymentStatusMessageKey)).toEqual([
      'paymentPending',
      'paymentApproved',
      'paymentDeclined',
      'paymentDeclined',
      'paymentError',
    ]);
    expect(statuses.map(paymentStatusTone)).toEqual(['info', 'success', 'error', 'error', 'error']);
  });

  it('permite reintentar solo un cobro final que no se aprobó', () => {
    expect(statuses.map((status) => canRetry(payment(status)))).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
  });

  it('conserva el token de seguimiento del cobro cuando la consulta lo trae vacío', () => {
    const charged = { ...payment('PENDING'), trackingToken: 'track-1' };
    const polled = { ...payment('APPROVED'), trackingToken: null };
    const other = { ...polled, reference: 'ref-2' };
    const renewed = { ...polled, trackingToken: 'track-2' };

    expect(mergePaymentView(charged, polled)).toEqual({ ...polled, trackingToken: 'track-1' });
    expect(mergePaymentView(charged, other)).toBe(other);
    expect(mergePaymentView(charged, renewed)).toBe(renewed);
    expect(mergePaymentView(null, polled)).toBe(polled);
  });

  it('traduce cada falla del cobro', () => {
    expect(failureMessageKey('OUT_OF_STOCK')).toBe('outOfStock');
    expect(failureMessageKey('GATEWAY_NOT_CONFIGURED')).toBe('gatewayMissing');
    expect(failureMessageKey('PAYMENT_ERROR')).toBe('paymentError');
  });

  it('pide reglamento aceptado, token, nada en curso y un total positivo', () => {
    const ready = { accepted: true, hasToken: true, busy: false, totalInCents: 3_130_000 };

    expect(canPay(ready)).toBe(true);
    expect(canPay({ ...ready, accepted: false })).toBe(false);
    expect(canPay({ ...ready, hasToken: false })).toBe(false);
    expect(canPay({ ...ready, busy: true })).toBe(false);
    expect(canPay({ ...ready, totalInCents: 0 })).toBe(false);
  });
});
