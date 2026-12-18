import { Result } from '@/shared/domain/result';

import { digitsOnly, isCardComplete, type CardDraft } from '../domain/card';
import type { CardTokenizer, CardTokens, TokenizeError } from '../domain/card-tokenizer';

export type CardError = TokenizeError | 'INVALID_CARD';

export async function tokenizeCard(
  tokenizer: CardTokenizer,
  draft: CardDraft,
  now: Date,
): Promise<Result<CardTokens, CardError>> {
  if (!isCardComplete(draft, now)) return Result.fail('INVALID_CARD');
  return tokenizer.tokenize({
    number: digitsOnly(draft.number),
    expiry: draft.expiry,
    cvv: draft.cvv,
    holder: draft.holder.trim(),
  });
}
