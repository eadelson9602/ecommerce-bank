import type { Result } from '@/shared/domain/result';

import type { PaymentStatus } from './payment';

export interface TrackedOrder {
  reference: string;
  status: PaymentStatus;
  amountInCents: number;
}

// FORBIDDEN: el enlace no trae un token válido. UNAVAILABLE: el API no respondió.
export type TrackError = 'FORBIDDEN' | 'NOT_FOUND' | 'UNAVAILABLE';

export interface OrderTracker {
  track(reference: string, token: string | null): Promise<Result<TrackedOrder, TrackError>>;
}

const TRACK_ERROR_KEYS: Record<TrackError, string> = {
  FORBIDDEN: 'orderForbidden',
  NOT_FOUND: 'orderMissing',
  UNAVAILABLE: 'orderUnavailable',
};

export function trackErrorKey(error: TrackError): string {
  return TRACK_ERROR_KEYS[error];
}
