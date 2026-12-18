import { mount, type MountingOptions, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import { defineComponent } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createStore } from 'vuex';

import { createAppI18n } from '@/app/i18n';
import { primeVueOptions } from '@/app/theme/primevue';
import {
  createCatalogStore,
  type CatalogProduct,
  type CatalogRepository,
  type CatalogState,
} from '@/features/catalog';
import { createCheckoutStore, type CartGateway, type CheckoutState } from '@/features/checkout';
import {
  CARD_TOKENIZER,
  ORDER_TRACKER,
  PAYMENT_GATEWAY,
  type CardTokenizer,
  type OrderTracker,
  type PaymentGateway,
} from '@/features/payments';
import { Result } from '@/shared/domain/result';
import { fakeCartGateway } from './fake-cart-gateway';
import { fakePaymentGateway } from './fake-payment-gateway';

export interface MountEnvOptions {
  products?: CatalogProduct[];
  catalogFails?: boolean;
  cartGateway?: CartGateway;
  paymentGateway?: PaymentGateway;
  cardTokenizer?: CardTokenizer;
  orderTracker?: OrderTracker;
  initialPath?: string;
}

const EmptyRoute = defineComponent({ name: 'EmptyRoute', render: () => null });

function ensureDomApis(): void {
  if (typeof window === 'undefined') return;
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

export async function createMountEnv(options: MountEnvOptions = {}) {
  ensureDomApis();
  const products = options.products ?? [];
  const catalogRepo: CatalogRepository = {
    list: () =>
      Promise.resolve(options.catalogFails ? Result.fail('UNAVAILABLE') : Result.ok(products)),
    find: (id: string) => {
      if (options.catalogFails) return Promise.resolve(Result.fail('UNAVAILABLE'));
      const found = products.find((item) => item.id === id) ?? null;
      return Promise.resolve(Result.ok(found));
    },
  };
  const cartGw = options.cartGateway ?? fakeCartGateway().gateway;
  const store = createStore<{ catalog: CatalogState; checkout: CheckoutState }>({
    modules: {
      catalog: createCatalogStore(catalogRepo),
      checkout: createCheckoutStore(cartGw),
    },
  });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'catalog', component: EmptyRoute },
      { path: '/products/:id', name: 'product', component: EmptyRoute },
      { path: '/cart', name: 'cart', component: EmptyRoute },
      { path: '/checkout', name: 'checkout', component: EmptyRoute },
      { path: '/orders/:reference', name: 'order', component: EmptyRoute },
    ],
  });
  await router.push(options.initialPath ?? '/');
  await router.isReady();
  const i18n = createAppI18n('es');
  const payGw = options.paymentGateway ?? fakePaymentGateway().gateway;
  const tokenizer: CardTokenizer = options.cardTokenizer ?? {
    tokenize: () => Promise.resolve(Result.ok({ cardToken: 'tok_1', acceptanceToken: 'acc_1' })),
  };
  const tracker: OrderTracker = options.orderTracker ?? {
    track: (reference) =>
      Promise.resolve(
        Result.ok({
          reference,
          status: 'APPROVED',
          amountInCents: 2_840_000,
          delivery: {
            id: 'deliv-1',
            reference,
            status: 'ASIGNADA',
            addressLine: 'Calle 10 # 20-30',
            city: 'Bogotá',
            region: 'Cundinamarca',
            shippingMethod: 'URBAN',
          },
        }),
      ),
  };

  function render(component: any, mountOptions: MountingOptions<any> = {}): VueWrapper<any> {
    return mount(component, {
      ...mountOptions,
      global: {
        ...mountOptions.global,
        plugins: [
          store,
          router,
          i18n,
          [PrimeVue, primeVueOptions],
          ...(mountOptions.global?.plugins ?? []),
        ],
        provide: {
          [CARD_TOKENIZER as symbol]: tokenizer,
          [PAYMENT_GATEWAY as symbol]: payGw,
          [ORDER_TRACKER as symbol]: tracker,
          ...(mountOptions.global?.provide ?? {}),
        },
      },
    });
  }

  return { store, router, i18n, render };
}

export function sampleProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 'p1',
    name: 'Café Especial',
    description: 'Grano de origen único',
    priceInCents: 1_850_000,
    availableUnits: 4,
    image: {
      src: '/media/cafe.webp',
      webpSrcSet: '/media/cafe.webp 768w',
      avifSrcSet: '/media/cafe.avif 768w',
      width: 800,
      height: 1000,
    },
    ...overrides,
  };
}
