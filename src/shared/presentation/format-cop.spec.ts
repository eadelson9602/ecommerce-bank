import { describe, expect, it } from '@jest/globals';

import { formatCop } from './format-cop';

describe('formatCop', () => {
  it('muestra pesos sin decimales a partir de centavos', () => {
    const plain = (value: string) => value.replace(/\s/g, ' ');

    expect(plain(formatCop(1_850_000, 'es'))).toBe('$ 18.500');
    expect(plain(formatCop(1_850_000, 'en'))).toBe('COP 18,500');
  });
});
