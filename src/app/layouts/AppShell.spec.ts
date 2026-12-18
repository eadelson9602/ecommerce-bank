/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { flushPromises } from '@vue/test-utils';

import App from '../App.vue';
import AppShell from './AppShell.vue';
import { createMountEnv } from '@test/mount-helper';

describe('AppShell y App', () => {
  it('renderiza la barra, pie de página y permite cambiar el idioma', async () => {
    const env = await createMountEnv();
    const wrapper = env.render(AppShell, {
      slots: { default: '<div class="slot-probe">Contenido</div>' },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Ecommerce Bank');
    expect(wrapper.find('.slot-probe').text()).toBe('Contenido');

    const buttons = wrapper.findAll('.shell__tools button');
    const enBtn = buttons.find((b) => b.text() === 'EN');
    await enBtn?.trigger('click');
    await flushPromises();

    expect(env.i18n.global.locale.value).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('monta App con RouterView dentro de AppShell', async () => {
    const env = await createMountEnv();
    const wrapper = env.render(App);
    await flushPromises();

    expect(wrapper.find('.shell').exists()).toBe(true);
  });
});
