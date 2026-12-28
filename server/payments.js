import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { minorUnits } from '../src/lib/money.js';

export class PaymentError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function respond(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

export function failure(res, error) {
  if (error instanceof PaymentError) return respond(res, error.status, { error: error.message });
  console.error('Payment processing failed', error.code ?? error.name);
  return respond(res, 500, { error: 'Could not confirm payment status. Check My account before retrying.' });
}

export function database() {
  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (
    !VITE_SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !RAZORPAY_KEY_SECRET ||
    !process.env.RAZORPAY_WEBHOOK_SECRET ||
    !/^rzp_(test|live)_/.test(RAZORPAY_KEY_ID)
  ) {
    throw new PaymentError(503, 'Payments are not configured yet.');
  }
  return createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function checkSignature(message, signature, secret) {
  if (
    !secret ||
    typeof signature !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(signature) ||
    !timingSafeEqual(createHmac('sha256', secret).update(message).digest(), Buffer.from(signature, 'hex'))
  ) {
    throw new PaymentError(400, 'Invalid payment signature.');
  }
}

async function razorpay(path, payload) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString(
    'base64',
  );
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: payload ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new PaymentError(
      502,
      'Razorpay could not process this request. Check payment history before retrying.',
    );
  return response.json();
}

export async function row(query) {
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}

async function published(db, table, id) {
  const item = await row(db.from(table).select('*').eq('id', id).eq('is_published', true));
  if (!item) throw new PaymentError(404, 'This item is no longer available.');
  return item;
}

export async function createOrder(db, user, { kind, id, currency, expectedAmount }) {
  if (
    !['offer', 'recording'].includes(kind) ||
    !['INR', 'USD'].includes(currency) ||
    typeof id !== 'string' ||
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)
  ) {
    throw new PaymentError(400, 'Invalid item or currency.');
  }
  const profile = await row(db.from('user_profiles').select('*').eq('user_id', user.id));
  if (!profile) throw new PaymentError(428, 'Complete your profile to continue.');
  if (profile.is_suspended) throw new PaymentError(403, 'Purchases are disabled for this profile.');
  const offer = kind === 'offer';
  const item = await published(db, offer ? 'offers' : 'shop_recordings', id);
  await published(db, offer ? 'offer_categories' : 'shop_categories', item.category_id);
  if (offer && item.service_group_id) {
    const group = await published(db, 'offer_service_groups', item.service_group_id);
    if (group.category_id !== item.category_id) throw new PaymentError(404, 'Unavailable group.');
  }
  const price =
    currency === 'INR'
      ? (item.domestic_price ?? item.price_inr)
      : (item.international_price ?? item.price_usd);
  const amount = minorUnits(price, currency);
  if (!amount || amount !== expectedAmount)
    throw new PaymentError(409, 'Price changed or unavailable. Refresh and try again.');
  const key = process.env.RAZORPAY_KEY_ID;
  const test = key.startsWith('rzp_test_');
  const previous = await row(
    db
      .from('payment_orders')
      .select('order_id')
      .eq('user_id', user.id)
      .eq('item_id', id)
      .eq('item_kind', kind)
      .eq('currency', currency)
      .eq('amount', amount)
      .eq('test_mode', test)
      .eq('status', 'pending')
      .gte('created_at', new Date(Date.now() - 900000).toISOString())
      .order('created_at', { ascending: false })
      .limit(1),
  );
  let orderId = previous?.order_id;
  if (!orderId) {
    const order = await razorpay('orders', { amount, currency, receipt: randomUUID() });
    if (!/^order_[A-Za-z0-9]+$/.test(order.id) || order.amount !== amount || order.currency !== currency) {
      throw new PaymentError(502, 'Unexpected Razorpay order.');
    }
    orderId = order.id;
    const { error } = await db.from('payment_orders').insert({
      order_id: orderId,
      user_id: user.id,
      customer_email: user.email ?? '',
      item_kind: kind,
      item_id: id,
      title: item.title,
      amount,
      currency,
      test_mode: test,
    });
    if (error) throw error;
  }
  return {
    key,
    order_id: orderId,
    amount,
    currency,
    description: item.title,
    prefill: {
      name: `${profile.first_name} ${profile.last_name}`,
      email: user.email,
      contact: profile.phone,
    },
  };
}

export function paymentUpdate(order, payment) {
  if (
    payment.order_id !== order.order_id ||
    payment.amount !== order.amount ||
    payment.currency !== order.currency ||
    !/^pay_[a-zA-Z0-9]+$/.test(payment.id) ||
    (order.payment_id && order.payment_id !== payment.id)
  ) {
    throw new PaymentError(409, 'Payment does not match this order.');
  }
  if (payment.status === 'failed') return { status: 'failed' };
  if (!['captured', 'refunded'].includes(payment.status) || !payment.captured) return null;
  const refunded = payment.amount_refunded ?? 0;
  return {
    payment_id: payment.id,
    paid_at: order.paid_at ?? new Date().toISOString(),
    refunded,
    status: refunded === order.amount ? 'refunded' : refunded ? 'partially_refunded' : 'paid',
  };
}

export async function reconcile(db, order, paymentId) {
  if (order.test_mode !== process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_')) {
    throw new PaymentError(409, 'Order belongs to a different Razorpay mode.');
  }
  const { items } = await razorpay(`orders/${order.order_id}/payments`);
  const payment =
    items.find((p) => p.id === (order.payment_id || paymentId)) ?? items.find((p) => p.captured) ?? items[0];
  if (paymentId && payment?.id !== paymentId)
    throw new PaymentError(409, 'Payment not found yet.');
  const update = payment && paymentUpdate(order, payment);
  if (!update) return order.status;
  // A delayed failed attempt must not overwrite a capture or reverse a refund.
  let query = db.from('payment_orders').update(update).eq('order_id', order.order_id);
  if (update.status === 'failed') query = query.is('payment_id', null);
  else query = query.lte('refunded', update.refunded);
  const saved = await row(query.select('status'));
  return (
    saved?.status ??
    (await row(db.from('payment_orders').select('status').eq('order_id', order.order_id))).status
  );
}
