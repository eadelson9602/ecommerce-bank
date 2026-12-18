import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue';

export const REDIRECT_SECONDS = 8;

export function useRedirectCountdown(
  active: Ref<boolean>,
  onDone: () => unknown,
  seconds = REDIRECT_SECONDS,
) {
  const remaining = ref<number | null>(null);
  let timer: ReturnType<typeof setInterval> | undefined;

  function stop(): void {
    clearInterval(timer);
    timer = undefined;
    remaining.value = null;
  }

  function tick(): void {
    const next = (remaining.value ?? 1) - 1;
    if (next > 0) {
      remaining.value = next;
      return;
    }
    stop();
    void onDone();
  }

  function start(): void {
    stop();
    remaining.value = seconds;
    timer = setInterval(tick, 1000);
  }

  watch(active, (on) => (on ? start() : stop()), { immediate: true });
  if (getCurrentScope()) onScopeDispose(stop);

  return { remaining, stop };
}
