// Paso del pago que tiene abierto el comprador: el formulario de tarjeta o el resumen.
export type PaymentStep = 'card' | 'summary';

export type PaymentStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export interface PaymentView {
  reference: string;
  status: PaymentStatus;
  amountInCents: number;
  threeDsHtml: string | null;
  trackingToken: string | null;
}

// OUT_OF_STOCK: otro comprador se llevó las unidades. GATEWAY_NOT_CONFIGURED: el API no tiene
// llaves. PAYMENT_ERROR: la pasarela rechazó el cobro o no se pudo consultar.
export type PayFailure = 'OUT_OF_STOCK' | 'GATEWAY_NOT_CONFIGURED' | 'PAYMENT_ERROR';

export type PaymentTone = 'success' | 'info' | 'error';

const FAILURE_KEYS: Record<PayFailure, string> = {
  OUT_OF_STOCK: 'outOfStock',
  GATEWAY_NOT_CONFIGURED: 'gatewayMissing',
  PAYMENT_ERROR: 'paymentError',
};

export function failureMessageKey(failure: PayFailure): string {
  return FAILURE_KEYS[failure];
}

// El token de seguimiento solo viene en la respuesta del cobro; el API guarda su hash y las
// consultas de estado lo traen vacío. Se conserva mientras sea el mismo cobro.
export function mergePaymentView(previous: PaymentView | null, next: PaymentView): PaymentView {
  if (next.trackingToken || previous?.reference !== next.reference) return next;
  return { ...next, trackingToken: previous.trackingToken };
}

export function isPaymentFinal(status: PaymentStatus): boolean {
  return status !== 'PENDING';
}

export function paymentStatusMessageKey(status: PaymentStatus): string {
  if (status === 'APPROVED') return 'paymentApproved';
  if (status === 'DECLINED' || status === 'VOIDED') return 'paymentDeclined';
  if (status === 'ERROR') return 'paymentError';
  return 'paymentPending';
}

export function paymentStatusTone(status: PaymentStatus): PaymentTone {
  if (status === 'APPROVED') return 'success';
  if (status === 'PENDING') return 'info';
  return 'error';
}

// Un rechazo final permite reintentar con otra tarjeta; el aprobado no.
export function canRetry(payment: PaymentView): boolean {
  return isPaymentFinal(payment.status) && payment.status !== 'APPROVED';
}

export function canPay(input: {
  accepted: boolean;
  hasToken: boolean;
  busy: boolean;
  totalInCents: number;
}): boolean {
  return input.accepted && input.hasToken && !input.busy && input.totalInCents > 0;
}
