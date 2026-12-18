import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { effectScope } from 'vue';

import { Result } from '@/shared/domain/result';

import type { OrderTracker, TrackError, TrackedOrder } from '../../domain/order';
import { useOrderTracking } from './use-order-tracking';

type Reply = Result<TrackedOrder, TrackError>;

const pending: TrackedOrder = { reference: 'ref-1', status: 'PENDING', amountInCents: 3_130_000 };
const approved: TrackedOrder = { ...pending, status: 'APPROVED' };

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

function fakeTracker(replies: Reply[]) {
  const calls: string[] = [];
  const tracker: OrderTracker = {
    track: (reference, token) => {
      calls.push(`${reference} ${token}`);
      return Promise.resolve(replies.shift() ?? Result.ok(pending));
    },
  };
  return { tracker, calls };
}

describe('useOrderTracking', () => {
  it('consulta mientras está pendiente y para al cerrarse', async () => {
    const { tracker, calls } = fakeTracker([Result.ok(pending), Result.ok(approved)]);
    const tracking = useOrderTracking(tracker, { intervalMs: 1000 });

    await tracking.load('ref-1', 'tok');
    expect(tracking.order.value).toEqual(pending);
    await jest.advanceTimersByTimeAsync(1000);
    await jest.advanceTimersByTimeAsync(5000);

    expect(tracking.order.value).toEqual(approved);
    expect(calls).toEqual(['ref-1 tok', 'ref-1 tok']);
  });

  it('muestra el rechazo de un enlace ajeno', async () => {
    const { tracker } = fakeTracker([Result.fail('FORBIDDEN')]);
    const tracking = useOrderTracking(tracker);

    await tracking.load('ref-1', 'otro');

    expect(tracking.order.value).toBeNull();
    expect(tracking.failure.value).toBe('FORBIDDEN');
  });

  it('un tropiezo de red no borra la compra que ya se mostraba', async () => {
    const { tracker } = fakeTracker([
      Result.ok(pending),
      Result.fail('UNAVAILABLE'),
      Result.ok(approved),
    ]);
    const tracking = useOrderTracking(tracker, { intervalMs: 1000 });

    await tracking.load('ref-1', null);
    await jest.advanceTimersByTimeAsync(1000);
    expect(tracking.order.value).toEqual(pending);
    expect(tracking.failure.value).toBeNull();
    await jest.advanceTimersByTimeAsync(1000);

    expect(tracking.order.value).toEqual(approved);
  });

  it('no superpone consultas', async () => {
    const { tracker, calls } = fakeTracker([Result.ok(approved)]);
    const tracking = useOrderTracking(tracker);

    await Promise.all([tracking.load('ref-1', null), tracking.load('ref-1', null)]);

    expect(calls).toHaveLength(1);
  });

  it('deja de consultar al desmontarse', async () => {
    const { tracker, calls } = fakeTracker([]);
    const scope = effectScope();
    const tracking = scope.run(() => useOrderTracking(tracker, { intervalMs: 1000 }))!;

    await tracking.load('ref-1', null);
    scope.stop();
    await jest.advanceTimersByTimeAsync(5000);

    expect(calls).toHaveLength(1);
  });
});
