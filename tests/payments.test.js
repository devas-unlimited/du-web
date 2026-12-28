import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { Readable } from 'node:stream';
import test from 'node:test';
import checkout from '../api/payments.js';
import webhook from '../api/razorpay-webhook.js';
import { paymentUpdate } from '../server/payments.js';
import { minorUnits } from '../src/lib/money.js';

const sign = (data, key) => createHmac('sha256', key).update(data).digest('hex');
const order = { order_id: 'order_123', amount: 350000, currency: 'INR' };
const captured = { ...order, id: 'pay_123', status: 'captured', captured: true };

test('formatted prices are parsed as exact subunits, not arbitrary numbers in text', () => {
  assert.equal(minorUnits('₹3,500', 'INR'), 350000);
  assert.equal(minorUnits('$70 USD', 'USD'), 7000);
  assert.equal(minorUnits('1,23,456.78', 'INR'), 12345678);
  for (const price of ['Contact us', '1e5', '1.001', '0', '$23', '50-100', '2,00']) {
    assert.equal(minorUnits(price, 'INR'), null);
  }
});

test('only matching captures are credited', () => {
  for (const change of [{ amount: 100 }, { currency: 'USD' }, { order_id: 'order_other' }]) {
    assert.throws(() => paymentUpdate(order, { ...captured, ...change }), { status: 409 });
  }
  assert.equal(paymentUpdate(order, { ...captured, status: 'authorized', captured: false }), null);
  assert.equal(paymentUpdate(order, { ...captured, amount_refunded: 100 }).status, 'partially_refunded');
});

async function call(handler, req) {
  const result = {};
  await handler(req, {
    writeHead(code) {
      result.status = code;
    },
    end(body) {
      result.body = JSON.parse(body);
    },
  });
  return result;
}

test('checkout and webhook handlers with mocked Supabase and Razorpay HTTP', async (t) => {
  const env = {
    VITE_SUPABASE_URL: 'https://example.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'mock-service',
    RAZORPAY_KEY_ID: 'rzp_test_mock',
    RAZORPAY_KEY_SECRET: 'mock-merchant',
  };
  const original = process.env;
  process.env = { ...original, ...env };
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  t.after(() => {
    process.env = original;
  });
  const id = '00000000-0000-4000-8000-000000000001';
  const request = (body) =>
    call(checkout, { method: 'POST', headers: { authorization: 'Bearer mock' }, body });
  const create = { action: 'create', id, kind: 'offer', expectedAmount: 350000, currency: 'INR' };
  let profile = null;
  let customer = 'customer';
  let saved;
  let payment = captured;
  let created = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = new URL(url).pathname;
    if (path === '/auth/v1/user') return Response.json({ id: customer, email: 'customer@example.org' });
    if (path === '/rest/v1/user_profiles') return Response.json(profile ? [profile] : []);
    if (path === '/rest/v1/offers')
      return Response.json([{ id, category_id: id, title: 'Session', domestic_price: '₹3,500' }]);
    if (path === '/rest/v1/offer_categories') return Response.json([{ id }]);
    if (path === '/rest/v1/payment_orders') {
      if (options.method === 'POST') {
        saved = { ...JSON.parse(options.body), status: 'pending', refunded: 0 };
        return new Response(null, { status: 201 });
      }
      if (options.method === 'PATCH') Object.assign(saved, JSON.parse(options.body));
      return Response.json(saved ? [saved] : []);
    }
    if (path === '/v1/orders') {
      created++;
      return Response.json({ id: order.order_id, ...JSON.parse(options.body) });
    }
    if (path === '/v1/orders/order_123/payments') return Response.json({ items: [payment] });
    throw new Error(`Unexpected path: ${path}`);
  });
  assert.equal((await call(checkout, { method: 'POST', headers: {}, body: create })).status, 401);
  assert.equal((await request(create)).status, 428);
  profile = { is_suspended: true };
  assert.equal((await request(create)).status, 403);
  profile.is_suspended = false;
  assert.equal((await request({ ...create, expectedAmount: 100 })).status, 409);
  assert.equal(created, 0);
  assert.equal((await request({ ...create, amount: 100 })).body.amount, 350000);
  assert.equal((await request(create)).body.order_id, order.order_id);
  assert.equal(created, 1);
  const verify = {
    action: 'verify',
    order_id: order.order_id,
    razorpay_payment_id: payment.id,
    razorpay_signature: sign('order_123|pay_123', env.RAZORPAY_KEY_SECRET),
  };
  customer = 'another';
  assert.equal((await request(verify)).status, 403);
  customer = 'customer';
  assert.equal((await request({ ...verify, razorpay_signature: 'invalid' })).status, 400);
  assert.equal(saved.status, 'pending');
  assert.equal((await request(verify)).body.status, 'paid');
  const raw = Buffer.from(JSON.stringify({ payload: { payment: { entity: payment } } }, null, 2));
  const notify = (signature) =>
    call(
      webhook,
      Object.assign(Readable.from([raw]), {
        method: 'POST',
        headers: { 'x-razorpay-signature': signature },
      }),
    );
  assert.equal((await notify('invalid')).status, 404);
  assert.equal((await request({ action: 'sync', order_id: order.order_id })).body.status, 'paid');
  process.env.RAZORPAY_WEBHOOK_SECRET = 'mock-webhook';
  assert.equal((await notify('invalid')).status, 400);
  const signature = sign(raw, process.env.RAZORPAY_WEBHOOK_SECRET);
  const paidAt = saved.paid_at;
  assert.equal((await notify(signature)).status, 200);
  assert.equal(saved.paid_at, paidAt);
  payment = { ...captured, status: 'refunded', amount_refunded: order.amount };
  assert.equal((await notify(signature)).status, 200);
  assert.equal(saved.status, 'refunded');
});
