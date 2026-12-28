import { getSupabase, type PaymentOrder } from '@/lib/supabase';
import { displayMoney, minorUnits, type Currency } from '@/lib/money';

export function priceInput(value: string, currency: Currency) {
  const amount = minorUnits(value, currency);
  return amount ? String(amount / 100) : '';
}

export function priceLabel(value: string, currency: Currency) {
  const amount = minorUnits(value, currency);
  return amount ? displayMoney(amount, currency) : '';
}

export function validatePrices(inr: string, usd: string) {
  return [inr, usd].every(
    (value) => !value.trim() || (/^\d+(\.\d{1,2})?$/.test(value.trim()) && minorUnits(value, 'INR')),
  );
}

export class CheckoutError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type CheckoutOrder = {
  key: string;
  order_id: string;
  amount: number;
  currency: Currency;
  description: string;
  prefill: { name: string; email: string; contact: string };
};
type Receipt = { razorpay_payment_id: string; razorpay_signature: string };
type Result = { status: PaymentOrder['status']; test: boolean };
type Options = CheckoutOrder & {
  name: string;
  theme: { color: string };
  handler: (receipt: Receipt) => void;
  modal: { ondismiss: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (options: Options) => { open(): void };
  }
}
let loading: Promise<void> | undefined;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading)
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => {
        loading = undefined;
        reject(new CheckoutError(503, 'Could not load Razorpay. Check your connection and retry.'));
      };
      document.head.appendChild(script);
    });
  return loading;
}

async function request<T>(body: object): Promise<T> {
  const { data } = await getSupabase().auth.getSession();
  if (!data.session) throw new CheckoutError(401, 'Sign in to continue.');
  const response = await fetch('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify(body),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new CheckoutError(503, 'Payments are unavailable. Check your account before retrying.');
  }
  const result = await response.json();
  if (!response.ok) throw new CheckoutError(response.status, result.error || 'Could not process payment.');
  return result;
}

export function syncPayment(order_id: string) {
  return request<Result>({ action: 'sync', order_id });
}

export async function pay(
  kind: PaymentOrder['item_kind'],
  id: string,
  currency: Currency,
  expectedAmount: number,
) {
  const order = await request<CheckoutOrder>({ action: 'create', kind, id, currency, expectedAmount });
  await loadCheckout();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new CheckoutError(503, 'Checkout could not load.');
  const receipt = await new Promise<Receipt | null>((resolve) => {
    new Razorpay({
      ...order,
      name: 'Devas Unlimited',
      theme: { color: '#9C1A33' },
      handler: resolve,
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
  if (!receipt) return null;
  return request<Result>({ ...receipt, action: 'verify', order_id: order.order_id });
}
