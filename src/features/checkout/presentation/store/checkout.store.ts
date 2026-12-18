import type { ActionContext, Module } from 'vuex';

import type { Result } from '@/shared/domain/result';

import {
  addToCart,
  changeQuantity,
  loadCart,
  removeLine,
  type LineInput,
} from '../../application/cart-use-cases';
import { saveContact } from '../../application/save-contact';
import type { CheckoutCart } from '../../domain/cart';
import type { CartGateway } from '../../domain/cart.gateway';
import type { CheckoutContact } from '../../domain/contact';

export interface CheckoutState {
  cart: CheckoutCart | null;
  status: 'idle' | 'ready' | 'error';
}

type Context = ActionContext<CheckoutState, object>;

export function createCheckoutStore(gateway: CartGateway): Module<CheckoutState, object> {
  async function load({ commit }: Context): Promise<CheckoutCart | null> {
    const result = await loadCart(gateway);
    if (!result.ok) {
      commit('failed');
      return null;
    }
    commit('ready', result.value);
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
    state: () => ({ cart: null, status: 'idle' }),
    mutations: {
      ready(state, cart: CheckoutCart | null) {
        state.cart = cart;
        state.status = 'ready';
      },
      failed(state) {
        state.status = 'error';
      },
    },
    actions: {
      load,
      async add(context, input: LineInput) {
        if (context.state.status === 'idle') await load(context);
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
    },
  };
}
