import type {
  CartError,
  CartGateway,
  CheckoutCart,
  CheckoutTransaction,
  DeliveryQuote,
} from '@/features/checkout';
import { Result } from '@/shared/domain/result';

export function cart(overrides: Partial<CheckoutCart> = {}): CheckoutCart {
  return {
    id: 's1',
    lines: [],
    productSubtotalInCents: 0,
    guestEmail: null,
    addressLine: null,
    city: null,
    region: null,
    shippingMethod: null,
    ...overrides,
  };
}

export function quote(overrides: Partial<DeliveryQuote> = {}): DeliveryQuote {
  return {
    productSubtotalInCents: 1_850_000,
    baseFeeInCents: 0,
    shippingInCents: 990_000,
    totalInCents: 2_840_000,
    ...overrides,
  };
}

export function transaction(overrides: Partial<CheckoutTransaction> = {}): CheckoutTransaction {
  return {
    reference: 'ref-1',
    status: 'PENDING',
    amountInCents: 2_840_000,
    productId: 'p1',
    ...overrides,
  };
}

type Reply<T> = Result<T, CartError>;

// Registra las llamadas y responde lo que se le cargue en cada método (por defecto, un carrito vacío).
export function fakeCartGateway(
  replies: Partial<Record<keyof CartGateway, Reply<unknown>[]>> = {},
) {
  const calls: string[] = [];
  const next = <T>(method: keyof CartGateway, fallback: Reply<T>): Promise<Reply<T>> => {
    const queued = replies[method]?.shift() as Reply<T> | undefined;
    return Promise.resolve(queued ?? fallback);
  };
  const gateway: CartGateway = {
    current: () => {
      calls.push('current');
      return next('current', Result.ok(null));
    },
    latestPayment: () => {
      calls.push('latestPayment');
      return next('latestPayment', Result.ok(null));
    },
    open: () => {
      calls.push('open');
      return next('open', Result.ok(cart()));
    },
    addLine: (productId, quantity) => {
      calls.push(`add ${productId} ${quantity}`);
      return next('addLine', Result.ok(cart()));
    },
    changeLine: (productId, quantity) => {
      calls.push(`change ${productId} ${quantity}`);
      return next('changeLine', Result.ok(cart()));
    },
    removeLine: (productId) => {
      calls.push(`remove ${productId}`);
      return next('removeLine', Result.ok(cart()));
    },
    saveContact: (contact) => {
      calls.push(`contact ${contact.email}`);
      return next('saveContact', Result.ok(cart({ guestEmail: contact.email })));
    },
    saveDelivery: (request) => {
      calls.push(`delivery ${request.shippingMethod} ${request.addressLine}`);
      return next('saveDelivery', Result.ok(quote()));
    },
  };
  return { gateway, calls };
}
