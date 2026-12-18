import { getCurrentScope, onScopeDispose, ref } from 'vue';

import { trackOrder } from '../../application/track-order';
import type { OrderTracker, TrackError, TrackedOrder } from '../../domain/order';
import { isPaymentFinal } from '../../domain/payment';

export function useOrderTracking(tracker: OrderTracker, { intervalMs = 2500 } = {}) {
  const order = ref<TrackedOrder | null>(null);
  const failure = ref<TrackError | null>(null);
  let timer: ReturnType<typeof setInterval> | undefined;
  let loading = false;

  async function load(reference: string, token: string | null): Promise<void> {
    if (loading) return;
    loading = true;
    const result = await trackOrder(tracker, reference, token);
    loading = false;
    if (result.ok) {
      order.value = result.value;
      failure.value = null;
      if (isPaymentFinal(result.value.status)) stop();
      else timer ??= setInterval(() => void load(reference, token), intervalMs);
      return;
    }
    // Un tropiezo de red mientras se espera el webhook no borra lo que ya se mostró.
    if (order.value && result.error === 'UNAVAILABLE') return;
    order.value = null;
    failure.value = result.error;
    stop();
  }

  function stop(): void {
    clearInterval(timer);
    timer = undefined;
  }

  if (getCurrentScope()) onScopeDispose(stop);

  return { order, failure, load, stop };
}
