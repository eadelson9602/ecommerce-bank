import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';

import { trackErrorKey, type OrderTracker } from '../domain/order';
import { trackOrder } from './track-order';

const order = { reference: 'ref-1', status: 'APPROVED' as const, amountInCents: 3_130_000 };

function fakeTracker() {
  const calls: string[] = [];
  const tracker: OrderTracker = {
    track: (reference, token) => {
      calls.push(`${reference} ${token}`);
      return Promise.resolve(Result.ok(order));
    },
  };
  return { tracker, calls };
}

describe('trackOrder', () => {
  it('consulta con la referencia y el token limpios', async () => {
    const { tracker, calls } = fakeTracker();

    await expect(trackOrder(tracker, ' ref-1 ', ' tok ')).resolves.toEqual(Result.ok(order));
    await trackOrder(tracker, 'ref-1', '  ');
    await trackOrder(tracker, 'ref-1', null);

    expect(calls).toEqual(['ref-1 tok', 'ref-1 null', 'ref-1 null']);
  });

  it('no consulta sin referencia', async () => {
    const { tracker, calls } = fakeTracker();

    await expect(trackOrder(tracker, '  ', 'tok')).resolves.toEqual(Result.fail('NOT_FOUND'));
    expect(calls).toEqual([]);
  });

  it('traduce cada error a su mensaje', () => {
    expect(trackErrorKey('FORBIDDEN')).toBe('orderForbidden');
    expect(trackErrorKey('NOT_FOUND')).toBe('orderMissing');
    expect(trackErrorKey('UNAVAILABLE')).toBe('orderUnavailable');
  });
});
