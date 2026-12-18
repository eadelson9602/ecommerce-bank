import { describe, expect, it } from '@jest/globals';

import { Result } from '@/shared/domain/result';

import type { CardDraft } from '../domain/card';
import type { CardTokenizer, CardTokens, TokenizeError } from '../domain/card-tokenizer';
import { tokenizeCard } from './tokenize-card';

const now = new Date(2026, 11, 17);
const draft = {
  number: '4242 4242 4242 4242',
  expiry: '12/29',
  cvv: '123',
  holder: ' Ada Lovelace ',
};

function fakeTokenizer(
  reply: Result<CardTokens, TokenizeError> = Result.ok({
    cardToken: 'tok_1',
    acceptanceToken: 'acc_1',
  }),
) {
  const seen: CardDraft[] = [];
  const tokenizer: CardTokenizer = {
    tokenize: (card) => {
      seen.push(card);
      return Promise.resolve(reply);
    },
  };
  return { tokenizer, seen };
}

describe('tokenizeCard', () => {
  it('manda a la pasarela el número sin espacios y el titular sin bordes', async () => {
    const { tokenizer, seen } = fakeTokenizer();

    await expect(tokenizeCard(tokenizer, draft, now)).resolves.toEqual(
      Result.ok({ cardToken: 'tok_1', acceptanceToken: 'acc_1' }),
    );
    expect(seen).toEqual([
      { number: '4242424242424242', expiry: '12/29', cvv: '123', holder: 'Ada Lovelace' },
    ]);
  });

  it('no llama a la pasarela con una tarjeta incompleta o vencida', async () => {
    const { tokenizer, seen } = fakeTokenizer();

    await expect(tokenizeCard(tokenizer, { ...draft, expiry: '10/26' }, now)).resolves.toEqual(
      Result.fail('INVALID_CARD'),
    );
    expect(seen).toEqual([]);
  });

  it('propaga el error de la pasarela', async () => {
    const { tokenizer } = fakeTokenizer(Result.fail('GATEWAY_NOT_CONFIGURED'));

    await expect(tokenizeCard(tokenizer, draft, now)).resolves.toEqual(
      Result.fail('GATEWAY_NOT_CONFIGURED'),
    );
  });
});
