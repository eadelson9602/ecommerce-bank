import type { DeliveryQuote } from './delivery';

export type CheckoutTransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

// Metadatos públicos del cobro para recuperar el paso tras recargar; nunca incluye PAN ni tokens.
export interface CheckoutTransaction {
  reference: string;
  status: CheckoutTransactionStatus;
  amountInCents: number;
  productId: string | null;
}

export function fallbackQuoteForTransaction(transaction: CheckoutTransaction): DeliveryQuote {
  return {
    productSubtotalInCents: 0,
    baseFeeInCents: 0,
    shippingInCents: 0,
    totalInCents: transaction.amountInCents,
  };
}
