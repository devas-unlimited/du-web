import {
  checkSignature,
  createOrder,
  database,
  failure,
  PaymentError,
  reconcile,
  respond,
  row,
} from '../server/payments.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return respond(res, 405, { error: 'POST required.' });
  try {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new PaymentError(401, 'Sign in to continue.');
    const db = database();
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    if (error || !user) throw new PaymentError(401, 'Please sign in again.');
    const body = req.body ?? {};
    if (body.action === 'create') return respond(res, 200, await createOrder(db, user, body));
    const { action, order_id, razorpay_payment_id, razorpay_signature } = body;
    if (
      !['verify', 'sync'].includes(action) ||
      typeof order_id !== 'string' ||
      !/^order_[a-zA-Z0-9]+$/.test(order_id)
    ) {
      throw new PaymentError(400, 'Invalid payment request.');
    }
    const order = await row(db.from('payment_orders').select('*').eq('order_id', order_id));
    if (!order) throw new PaymentError(404, 'Order not found.');
    if (order.user_id !== user.id) {
      if (
        action !== 'sync' ||
        !(await row(
          db
            .from('admin_access')
            .select('user_id')
            .eq('user_id', user.id)
            .eq('role', 'admin')
            .eq('is_active', true),
        ))
      )
        throw new PaymentError(403, 'Not your order.');
    }
    if (action === 'verify') {
      if (typeof razorpay_payment_id !== 'string' || !/^pay_[a-zA-Z0-9]+$/.test(razorpay_payment_id)) {
        throw new PaymentError(400, 'Invalid payment ID.');
      }
      checkSignature(
        `${order.order_id}|${razorpay_payment_id}`,
        razorpay_signature,
        process.env.RAZORPAY_KEY_SECRET,
      );
    }
    const status = await reconcile(db, order, action === 'verify' ? razorpay_payment_id : undefined);
    return respond(res, 200, { status, test: order.test_mode });
  } catch (error) {
    return failure(res, error);
  }
}
