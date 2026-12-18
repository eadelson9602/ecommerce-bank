import { Result } from '@/shared/domain/result';

import type { OrderTracker, TrackError, TrackedOrder } from '../domain/order';

export async function trackOrder(
  tracker: OrderTracker,
  reference: string,
  token: string | null,
): Promise<Result<TrackedOrder, TrackError>> {
  const clean = reference.trim();
  if (!clean) return Result.fail('NOT_FOUND');
  return tracker.track(clean, token?.trim() || null);
}
