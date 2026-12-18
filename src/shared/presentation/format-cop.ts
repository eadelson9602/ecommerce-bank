export function formatCop(cents: number, locale: string): string {
  const language = locale === 'en' ? 'en-US' : 'es-CO';
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(cents / 100);
}
