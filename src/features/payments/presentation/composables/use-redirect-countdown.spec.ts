import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { effectScope, nextTick, ref } from 'vue';

import { REDIRECT_SECONDS, useRedirectCountdown } from './use-redirect-countdown';

describe('useRedirectCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('cuenta los segundos y redirige una sola vez al llegar a cero', () => {
    const onDone = jest.fn();
    const { remaining } = useRedirectCountdown(ref(true), onDone, 3);

    expect(remaining.value).toBe(3);
    jest.advanceTimersByTime(2000);
    expect(remaining.value).toBe(1);
    expect(onDone).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1000);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(remaining.value).toBeNull();

    jest.advanceTimersByTime(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('arranca al activarse, se cancela al desactivarse y usa 8 s por defecto', async () => {
    const active = ref(false);
    const onDone = jest.fn();
    const { remaining } = useRedirectCountdown(active, onDone);
    expect(remaining.value).toBeNull();

    active.value = true;
    await nextTick();
    expect(remaining.value).toBe(REDIRECT_SECONDS);

    active.value = false;
    await nextTick();
    jest.advanceTimersByTime(REDIRECT_SECONDS * 1000);
    expect(remaining.value).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('detiene el temporizador cuando se destruye el componente', () => {
    const onDone = jest.fn();
    const scope = effectScope();
    scope.run(() => useRedirectCountdown(ref(true), onDone, 2));
    scope.stop();

    jest.advanceTimersByTime(5000);
    expect(onDone).not.toHaveBeenCalled();
  });
});
