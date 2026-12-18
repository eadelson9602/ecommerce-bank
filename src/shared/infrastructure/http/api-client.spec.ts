import { afterEach, describe, expect, it } from '@jest/globals';

import { apiJson, apiStatus, apiUrl } from './api-client';

type FakeResponse = { ok: boolean; status: number; json: () => Promise<unknown> };

const original = globalThis.fetch;
const calls: RequestInit[] = [];

function fakeFetch(responses: Record<string, FakeResponse>): void {
  globalThis.fetch = ((url: string, init?: RequestInit) => {
    calls.push(init ?? {});
    const path = new URL(url).pathname;
    return Promise.resolve(responses[path]);
  }) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = original;
  calls.length = 0;
});

describe('api-client', () => {
  it('arma la url sin doble barra y lee el estado de un error', () => {
    expect(apiUrl('http://localhost:3001/', '/api/products')).toBe(
      'http://localhost:3001/api/products',
    );
    expect(apiStatus({ status: 404 })).toBe(404);
    expect(apiStatus(new Error('red'))).toBeUndefined();
    expect(apiStatus(null)).toBeUndefined();
  });

  it('devuelve el json con credenciales y el vacío de un 204', async () => {
    fakeFetch({
      '/api/products': { ok: true, status: 200, json: () => Promise.resolve({ id: 'p1' }) },
      '/api/vacio': { ok: true, status: 204, json: () => Promise.resolve({}) },
    });

    await expect(apiJson('http://localhost:3001', '/api/products')).resolves.toEqual({
      id: 'p1',
    });
    await expect(apiJson('http://localhost:3001', '/api/vacio')).resolves.toBeUndefined();
    expect(calls[0]?.credentials).toBe('include');
    expect(calls[0]?.headers).toBeUndefined();
  });

  it('marca el cuerpo como json y conserva los headers recibidos', async () => {
    fakeFetch({ '/api/x': { ok: true, status: 200, json: () => Promise.resolve({}) } });

    await apiJson('http://localhost:3001', '/api/x', {
      method: 'POST',
      body: '{}',
      headers: { 'X-Request-Id': 'req-1' },
    });
    await apiJson('http://localhost:3001', '/api/x', {
      method: 'POST',
      body: '{}',
      headers: [['Content-Type', 'application/merge-patch+json']],
    });

    const first = new Headers(calls[0]?.headers);
    const second = new Headers(calls[1]?.headers);
    expect(first.get('content-type')).toBe('application/json');
    expect(first.get('x-request-id')).toBe('req-1');
    expect(second.get('content-type')).toBe('application/merge-patch+json');
  });

  it('rechaza con el estado y el cuerpo del error', async () => {
    fakeFetch({
      '/api/mal': { ok: false, status: 400, json: () => Promise.resolve({ message: 'x' }) },
      '/api/roto': { ok: false, status: 502, json: () => Promise.reject(new Error('no json')) },
    });

    await expect(apiJson('http://localhost:3001', '/api/mal')).rejects.toMatchObject({
      status: 400,
      payload: { message: 'x' },
    });
    await expect(apiJson('http://localhost:3001', '/api/roto')).rejects.toMatchObject({
      status: 502,
      payload: undefined,
    });
  });
});
