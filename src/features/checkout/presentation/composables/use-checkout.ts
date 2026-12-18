import { computed } from 'vue';
import { useStore } from 'vuex';

import type { LineInput } from '../../application/cart-use-cases';
import { unitCount, type CheckoutCart, type ShippingMethod } from '../../domain/cart';
import type { CheckoutContact } from '../../domain/contact';
import type { DeliveryQuote } from '../../domain/delivery';
import type { CheckoutTransaction } from '../../domain/transaction';
import type { CheckoutState } from '../store/checkout.store';

type CartAction = Promise<CheckoutCart | null>;

export function useCheckout() {
  const store = useStore<{ checkout: CheckoutState }>();
  const cart = computed(() => store.state.checkout.cart);
  return {
    cart,
    quote: computed(() => store.state.checkout.quote),
    transaction: computed(() => store.state.checkout.transaction),
    status: computed(() => store.state.checkout.status),
    lines: computed(() => cart.value?.lines ?? []),
    units: computed(() => unitCount(cart.value)),
    load: () => store.dispatch('checkout/load') as CartAction,
    add: (input: LineInput) => store.dispatch('checkout/add', input) as CartAction,
    setQuantity: (input: LineInput) => store.dispatch('checkout/setQuantity', input) as CartAction,
    remove: (productId: string) => store.dispatch('checkout/remove', productId) as CartAction,
    saveContact: (contact: CheckoutContact) =>
      store.dispatch('checkout/saveContact', contact) as CartAction,
    quoteDelivery: (method: ShippingMethod) =>
      store.dispatch('checkout/quoteDelivery', method) as Promise<DeliveryQuote | null>,
    recordTransaction: (transaction: CheckoutTransaction) =>
      store.dispatch('checkout/recordTransaction', transaction) as Promise<void>,
    clearTransaction: () => store.dispatch('checkout/clearTransaction') as Promise<void>,
  };
}
