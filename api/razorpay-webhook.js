import { checkSignature, database, failure, reconcile, respond, row } from '../server/payments.js';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return respond(res, 404, {});
  if (req.method !== 'POST') return respond(res, 405, {});
  try {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 1048576) return respond(res, 413, {});
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks);
    checkSignature(raw, req.headers['x-razorpay-signature'], process.env.RAZORPAY_WEBHOOK_SECRET);
    const event = JSON.parse(raw.toString());
    const payment = event.payload?.payment?.entity;
    const db = database();
    const orderId = payment?.order_id ?? event.payload?.order?.entity?.id;
    const refundPayment = event.payload?.refund?.entity?.payment_id;
    let query = db.from('payment_orders').select('*');
    if (orderId) query = query.eq('order_id', orderId);
    else if (refundPayment) query = query.eq('payment_id', refundPayment);
    else return respond(res, 200, {});
    const order = await row(query);
    if (order) await reconcile(db, order);
    return respond(res, 200, {});
  } catch (error) {
    return failure(res, error);
  }
}
