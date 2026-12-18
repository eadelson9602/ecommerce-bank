import type { ActionContext, Module } from 'vuex';

import type { Result } from '@/shared/domain/result';

import {
  addToCart,
  changeQuantity,
  loadCart,
  removeLine,
  type LineInput,
} from '../../application/cart-use-cases';
import { quoteDelivery } from '../../application/quote-delivery';
import { saveContact } from '../../application/save-contact';
import type { CheckoutCart, ShippingMethod } from '../../domain/cart';
import type { CartGateway } from '../../domain/cart.gateway';
import type { CheckoutContact } from '../../domain/contact';
import type { DeliveryQuote } from '../../domain/delivery';
import type { CheckoutTransaction } from '../../domain/transaction';

export interface CheckoutState {
  cart: CheckoutCart | null;
  quote: DeliveryQuote | null;
  transaction: CheckoutTransaction | null;
  status: 'idle' | 'ready' | 'error';
}

type Context = ActionContext<CheckoutState, object>;

export function createCheckoutStore(gateway: CartGateway): Module<CheckoutState, object> {
  async function hydratePayment({ commit }: Context, cart: CheckoutCart): Promise<void> {
    const latest = await gateway.latestPayment();
    if (!latest.ok || !latest.value) return;
    commit('transactionUpdated', latest.value);
    if (cart.shippingMethod && cart.lines.length > 0) {
      const quoted = await quoteDelivery(gateway, cart, cart.shippingMethod);
      if (quoted.ok) commit('quoted', { method: cart.shippingMethod, quote: quoted.value });
    }
  }

  async function load(context: Context): Promise<CheckoutCart | null> {
    const result = await loadCart(gateway);
    if (!result.ok) {
      context.commit('failed');
      return null;
    }
    context.commit('ready', result.value);
    if (result.value) await hydratePayment(context, result.value);
    return result.value;
  }

  // Si el API rechaza el cambio, se vuelve a leer el carrito para no mostrar datos viejos.
  async function settle(
    context: Context,
    result: Result<CheckoutCart, unknown>,
  ): Promise<CheckoutCart | null> {
    if (result.ok) {
      context.commit('ready', result.value);
      return result.value;
    }
    await load(context);
    context.commit('failed');
    return null;
  }

  return {
    namespaced: true,
    state: () => ({ cart: null, quote: null, transaction: null, status: 'idle' }),
    mutations: {
      // Un carrito nuevo invalida la cotización: cambió lo que se cobra o a dónde se envía.
      ready(state, cart: CheckoutCart | null) {
        state.cart = cart;
        state.quote = null;
        state.status = 'ready';
      },
      failed(state) {
        state.status = 'error';
      },
      quoted(state, { method, quote }: { method: ShippingMethod; quote: DeliveryQuote }) {
        if (state.cart) state.cart.shippingMethod = method;
        state.quote = quote;
      },
      transactionUpdated(state, transaction: CheckoutTransaction | null) {
        state.transaction = transaction;
      },
    },
    actions: {
      load,
      async add(context, input: LineInput) {
        if (context.state.status === 'idle') await load(context);
        context.commit('transactionUpdated', null);
        return settle(context, await addToCart(gateway, input, Boolean(context.state.cart)));
      },
      async setQuantity(context, input: LineInput) {
        return settle(context, await changeQuantity(gateway, input));
      },
      async remove(context, productId: string) {
        return settle(context, await removeLine(gateway, productId));
      },
      // El fallo del contacto lo muestra el formulario; el carrito sigue siendo válido.
      async saveContact({ commit }, contact: CheckoutContact) {
        const result = await saveContact(gateway, contact);
        if (!result.ok) return null;
        commit('ready', result.value);
        return result.value;
      },
      async quoteDelivery({ state, commit }, method: ShippingMethod) {
        if (!state.cart) return null;
        const result = await quoteDelivery(gateway, state.cart, method);
        if (!result.ok) return null;
        commit('quoted', { method, quote: result.value });
        return result.value;
      },
      recordTransaction({ commit }, transaction: CheckoutTransaction) {
        commit('transactionUpdated', transaction);
      },
      clearTransaction({ commit }) {
        commit('transactionUpdated', null);
      },
    },
  };
}
