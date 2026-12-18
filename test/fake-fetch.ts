export interface FakeReply {
  status: number;
  body?: unknown;
}

export interface FetchCall {
  url: string;
  init: RequestInit;
}

type Route = FakeReply | ((call: FetchCall) => FakeReply);

// Responde por "MÉTODO /ruta" o por "/ruta"; lo que no está en la tabla sale con 404.
export function installFakeFetch(routes: Record<string, Route>): {
  calls: FetchCall[];
  restore: () => void;
} {
  const original = globalThis.fetch;
  const calls: FetchCall[] = [];
  globalThis.fetch = ((input: string, init: RequestInit = {}) => {
    const call = { url: String(input), init };
    calls.push(call);
    const path = new URL(call.url, 'http://local.test').pathname;
    const method = (init.method ?? 'GET').toUpperCase();
    const route = routes[`${method} ${path}`] ?? routes[path];
    const reply = typeof route === 'function' ? route(call) : (route ?? { status: 404 });
    return Promise.resolve({
      ok: reply.status >= 200 && reply.status < 300,
      status: reply.status,
      json: () =>
        reply.body === undefined
          ? Promise.reject(new Error('sin cuerpo'))
          : Promise.resolve(reply.body),
    });
  }) as typeof fetch;
  return { calls, restore: () => (globalThis.fetch = original) };
}
