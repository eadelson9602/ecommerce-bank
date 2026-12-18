import { describe, expect, it } from '@jest/globals';
import { createApp } from 'vue';

import { Result } from '@/shared/domain/result';

import type { CardDraft } from '../../domain/card';
import type { CardTokenizer, CardTokens, TokenizeError } from '../../domain/card-tokenizer';
import { CARD_TOKENIZER, useCardTokenizer } from './card-tokenizer';
import { cardErrorKey, useCardForm } from './use-card-form';

const now = () => new Date(2026, 11, 17);
const tokens = { cardToken: 'tok_1', acceptanceToken: 'acc_1' };

function fakeTokenizer(reply: Result<CardTokens, TokenizeError> = Result.ok(tokens)) {
  const seen: CardDraft[] = [];
  const tokenizer: CardTokenizer = {
    tokenize: (card) => {
      seen.push(card);
      return Promise.resolve(reply);
    },
  };
  return { tokenizer, seen };
}

function fill(form: ReturnType<typeof useCardForm>) {
  form.number.value = '4242424242424242';
  form.expiry.value = '1229';
  form.cvv.value = '12a3';
  form.holder.value = 'Ada Lovelace';
}

describe('useCardForm', () => {
  it('marca el número inválido solo cuando ya tiene largo de tarjeta', () => {
    const form = useCardForm(fakeTokenizer().tokenizer, now);

    form.number.value = '4242';
    expect(form.numberInvalid.value).toBe(false);
    form.number.value = '4242424242424241';
    expect(form.numberInvalid.value).toBe(true);
  });

  it('da formato mientras se escribe y reconoce la marca', () => {
    const form = useCardForm(fakeTokenizer().tokenizer, now);

    fill(form);
    expect(form.numberInvalid.value).toBe(false);

    expect(form.number.value).toBe('4242 4242 4242 4242');
    expect(form.expiry.value).toBe('12/29');
    expect(form.cvv.value).toBe('123');
    expect(form.brand.value).toBe('visa');
    expect(form.complete.value).toBe(true);
  });

  it('entrega los tokens con la marca y borra la tarjeta del formulario', async () => {
    const { tokenizer, seen } = fakeTokenizer();
    const form = useCardForm(tokenizer, now);
    fill(form);

    await expect(form.submit()).resolves.toEqual({ brand: 'visa', ...tokens });

    expect(seen[0]?.number).toBe('4242424242424242');
    expect([form.number.value, form.expiry.value, form.cvv.value, form.holder.value]).toEqual([
      '',
      '',
      '',
      '',
    ]);
    expect(form.tokenizing.value).toBe(false);
  });

  it('guarda el error y conserva los datos para corregir', async () => {
    const form = useCardForm(fakeTokenizer(Result.fail('PAYMENT_ERROR')).tokenizer, now);
    fill(form);

    await expect(form.submit()).resolves.toBeNull();

    expect(form.error.value).toBe('PAYMENT_ERROR');
    expect(form.holder.value).toBe('Ada Lovelace');
    form.clear();
    expect(form.error.value).toBeNull();
  });

  it('no tokeniza sin marca reconocida ni dos veces a la vez', async () => {
    const { tokenizer, seen } = fakeTokenizer();
    const form = useCardForm(tokenizer, now);

    await expect(form.submit()).resolves.toBeNull();
    fill(form);
    const first = form.submit();
    await expect(form.submit()).resolves.toBeNull();
    await first;

    expect(seen).toHaveLength(1);
  });

  it('usa el reloj real por defecto', () => {
    const form = useCardForm(fakeTokenizer().tokenizer);
    fill(form);
    form.expiry.value = '01/20';

    expect(form.complete.value).toBe(false);
  });

  it('traduce cada error a su mensaje', () => {
    expect(cardErrorKey('INVALID_CARD')).toBe('cardInvalid');
    expect(cardErrorKey('GATEWAY_NOT_CONFIGURED')).toBe('gatewayMissing');
    expect(cardErrorKey('PAYMENT_ERROR')).toBe('paymentError');
  });
});

describe('useCardTokenizer', () => {
  const root = { render: () => null };

  it('toma el tokenizador provisto por la app', () => {
    const { tokenizer } = fakeTokenizer();
    const app = createApp(root).provide(CARD_TOKENIZER, tokenizer);

    expect(app.runWithContext(() => useCardTokenizer())).toBe(tokenizer);
  });

  it('falla claro si la app no lo provee', () => {
    expect(() => createApp(root).runWithContext(() => useCardTokenizer())).toThrow(
      'CARD_TOKENIZER',
    );
  });
});
