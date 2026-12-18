export type CardBrand = 'visa' | 'mastercard';

// Datos de la tarjeta tal como los escribe el comprador. Solo viven en el formulario y en la
// llamada de tokenización: nunca pasan por el store ni por el API propio.
export interface CardDraft {
  number: string;
  expiry: string;
  cvv: string;
  holder: string;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function luhnValid(value: string): boolean {
  const digits = value.replace(/\s/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function cardBrandHint(value: string): CardBrand | null {
  const digits = digitsOnly(value);
  if (digits.startsWith('4')) return 'visa';
  if (/^5[1-5]/.test(digits)) return 'mastercard';
  if (/^2(?:2[2-9]|[3-6]\d|7[01]|720)/.test(digits)) return 'mastercard';
  return null;
}

export function cardBrand(value: string): CardBrand | null {
  const digits = value.replace(/\s/g, '');
  if (!luhnValid(digits)) return null;
  if (/^4\d{12}(?:\d{3})?$/.test(digits)) return 'visa';
  if (/^5[1-5]\d{14}$/.test(digits)) return 'mastercard';
  if (/^2(?:2[2-9]\d|[3-6]\d{2}|7[01]\d|720)\d{12}$/.test(digits)) return 'mastercard';
  return null;
}

export function formatCardNumber(value: string): string {
  return (
    digitsOnly(value)
      .slice(0, 19)
      .match(/.{1,4}/g)
      ?.join(' ') ?? ''
  );
}

export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

// MM/AA con mes real y sin vencer: la tarjeta sirve hasta el último día de su mes.
export function isExpiryValid(expiry: string, now: Date): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  return year * 12 + month >= now.getFullYear() * 12 + now.getMonth() + 1;
}

export function isCardComplete(draft: CardDraft, now: Date): boolean {
  return (
    cardBrand(draft.number) !== null &&
    isExpiryValid(draft.expiry, now) &&
    /^\d{3,4}$/.test(draft.cvv) &&
    draft.holder.trim().length > 0
  );
}
