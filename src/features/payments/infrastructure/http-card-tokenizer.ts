import { Result } from '@/shared/domain/result';
import { apiJson, apiStatus } from '@/shared/infrastructure/http/api-client';

import type { CardDraft } from '../domain/card';
import type { CardTokenizer, TokenizeError } from '../domain/card-tokenizer';

interface Acceptance {
  acceptanceToken: string;
  publicKey: string;
  tokenizeUrl: string;
}

// El API entrega la llave pública y el token de aceptación; la tarjeta va directo a la pasarela
// y al API propio solo llega el token resultante.
export function createHttpCardTokenizer(apiBase: string): CardTokenizer {
  return {
    async tokenize(card) {
      let acceptance: Acceptance;
      try {
        acceptance = await apiJson<Acceptance>(apiBase, '/api/payments/acceptance');
      } catch (error) {
        return Result.fail(acceptanceError(apiStatus(error)));
      }
      const cardToken = await requestToken(acceptance, card);
      if (!cardToken) return Result.fail('PAYMENT_ERROR');
      return Result.ok({ cardToken, acceptanceToken: acceptance.acceptanceToken });
    },
  };
}

function acceptanceError(status: number | undefined): TokenizeError {
  return status === 503 ? 'GATEWAY_NOT_CONFIGURED' : 'PAYMENT_ERROR';
}

async function requestToken(acceptance: Acceptance, card: CardDraft): Promise<string> {
  try {
    const response = await fetch(acceptance.tokenizeUrl, {
      method: 'POST',
      credentials: 'omit',
      headers: {
        Authorization: `Bearer ${acceptance.publicKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(gatewayCard(card)),
    });
    if (!response.ok) return '';
    return tokenId(await response.json());
  } catch {
    return '';
  }
}

function gatewayCard(card: CardDraft): Record<string, string> {
  const [month, year] = card.expiry.split('/');
  return {
    number: card.number,
    exp_month: month,
    exp_year: year,
    cvc: card.cvv,
    card_holder: card.holder,
  };
}

function tokenId(body: unknown): string {
  if (!body || typeof body !== 'object' || !('data' in body)) return '';
  const data = body.data;
  if (!data || typeof data !== 'object' || !('id' in data)) return '';
  return typeof data.id === 'string' ? data.id : '';
}
