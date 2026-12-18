import { Result } from '@/shared/domain/result';
import { apiJson, apiStatus } from '@/shared/infrastructure/http/api-client';

import type { OrderTracker, TrackError, TrackedOrder } from '../domain/order';

export function trackError(status: number | undefined): TrackError {
  if (status === 401 || status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  return 'UNAVAILABLE';
}

export function createHttpOrderTracker(apiBase: string): OrderTracker {
  return {
    async track(reference, token) {
      const query = token ? `?token=${encodeURIComponent(token)}` : '';
      try {
        const path = `/api/orders/${encodeURIComponent(reference)}${query}`;
        return Result.ok(await apiJson<TrackedOrder>(apiBase, path));
      } catch (error) {
        return Result.fail(trackError(apiStatus(error)));
      }
    },
  };
}
