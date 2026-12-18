import { computed, getCurrentScope, onScopeDispose, ref } from 'vue';

import { chargeCheckout } from '../../application/charge-checkout';
import type { CardTokens } from '../../domain/card-tokenizer';
import { mergePaymentView, type PayFailure, type PaymentView } from '../../domain/payment';
import type { PaymentGateway } from '../../domain/payment.gateway';

export interface PaymentOptions {
  newKey?: () => string;
  intervalMs?: number;
  // Consultas fallidas seguidas antes de dejar de esperar al webhook.
  maxMisses?: number;
  onPaymentChange?: (payment: PaymentView) => unknown;
  onApproved?: (payment: PaymentView) => unknown;
}

export type RestoredPayment = Pick<PaymentView, 'reference' | 'status' | 'amountInCents'>;

export function usePayment(
  gateway: PaymentGateway,
  {
    newKey = () => crypto.randomUUID(),
    intervalMs = 2500,
    maxMisses = 3,
    onPaymentChange = () => undefined,
    onApproved = () => undefined,
  }: PaymentOptions = {},
) {
  const payment = ref<PaymentView | null>(null);
  const failure = ref<PayFailure | null>(null);
  const charging = ref(false);
  const busy = computed(() => charging.value || payment.value?.status === 'PENDING');
  let timer: ReturnType<typeof setInterval> | undefined;
  let refreshing = false;
  let misses = 0;

  async function pay(tokens: CardTokens): Promise<void> {
    if (busy.value) return;
    charging.value = true;
    failure.value = null;
    const result = await chargeCheckout(gateway, tokens, newKey());
    charging.value = false;
    if (result.ok) await settle(result.value);
    else failure.value = result.error;
  }

  async function settle(next: PaymentView): Promise<void> {
    const merged = mergePaymentView(payment.value, next);
    payment.value = merged;
    await onPaymentChange(merged);
    if (merged.status === 'PENDING') {
      timer ??= setInterval(() => void refresh(), intervalMs);
      return;
    }
    stop();
    if (merged.status === 'APPROVED') await onApproved(merged);
  }

  function hydrate(restored: RestoredPayment): void {
    if (payment.value?.reference === restored.reference) return;
    payment.value = { ...restored, threeDsHtml: null, trackingToken: null };
    failure.value = null;
    if (restored.status === 'PENDING') {
      timer ??= setInterval(() => void refresh(), intervalMs);
    }
  }

  async function refresh(): Promise<void> {
    if (!payment.value || refreshing) return;
    refreshing = true;
    const result = await gateway.status(payment.value.reference);
    refreshing = false;
    if (result.ok) {
      misses = 0;
      await settle(result.value);
      return;
    }
    misses += 1;
    if (misses < maxMisses) return;
    stop();
    failure.value = result.error;
  }

  function stop(): void {
    clearInterval(timer);
    timer = undefined;
    misses = 0;
  }

  function reset(): void {
    stop();
    payment.value = null;
    failure.value = null;
  }

  if (getCurrentScope()) onScopeDispose(stop);

  return { payment, failure, charging, busy, pay, hydrate, refresh, reset };
}
