import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getSupabase, type PaymentOrder } from '@/lib/supabase';
import { displayMoney } from '@/lib/money';
import { CheckoutError, syncPayment } from '@/lib/payments';

const labels = {
  pending: 'Pending',
  failed: 'Failed',
  paid: 'Paid',
  partially_refunded: 'Partially refunded',
  refunded: 'Refunded',
};

export default function PaymentHistory({ userId }: { userId?: string }) {
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [status, setStatus] = useState<PaymentOrder['status'] | ''>('');
  const [mode, setMode] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const size = userId ? 5 : 20;
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(
      async () => {
        const query = getSupabase()
          .from('payment_orders')
          .select('*')
          .order('created_at', { ascending: false });
        if (userId) query.eq('user_id', userId);
        if (status) query.eq('status', status);
        if (mode) query.eq('test_mode', mode === 'test');
        const term = search.trim().replace(/[^\p{L}\p{N} @.+_-]/gu, '');
        if (term)
          query.or(
            ['title', 'order_id', 'payment_id', 'customer_email']
              .map((key) => `${key}.ilike."*${term}*"`)
              .join(','),
          );
        const { data, error } = await query.range(offset, offset + size);
        if (!current) return;
        setLoading(false);
        setOrders(data?.slice(0, size) ?? []);
        setMore((data?.length ?? 0) > size);
        if (error) setError('Payment history is unavailable. Please refresh.');
      },
      search ? 250 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [userId, status, mode, search, offset, revision, size]);

  async function sync(id: string) {
    setSyncing(id);
    setError('');
    try {
      await syncPayment(id);
      setRevision((n) => n + 1);
    } catch (e) {
      setError(e instanceof CheckoutError ? e.message : 'Could not sync with Razorpay.');
    } finally {
      setSyncing('');
    }
  }
  return (
    <section className="mt-6 rounded-2xl border bg-white text-left text-sm [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        {userId ? (
          <h2 className="mr-auto font-serif text-2xl font-semibold">Payment history</h2>
        ) : (
          <>
            <input
              type="search"
              className="min-w-0 flex-[1_1_14rem] rounded-xl border p-3"
              aria-label="Search payments"
              placeholder="Email, product or payment ID"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOffset(0);
              }}
            />
            <select
              aria-label="Payment status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as typeof status);
                setOffset(0);
              }}
              className="rounded-xl border bg-cream p-3"
            >
              <option value="">All statuses</option>
              {Object.entries(labels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Payment mode"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setOffset(0);
              }}
              className="rounded-xl border bg-cream p-3"
            >
              <option value="">All modes</option>
              <option value="live">Live</option>
              <option value="test">Test</option>
            </select>
          </>
        )}
        <button
          className="rounded-xl border p-3"
          aria-label="Refresh payments"
          onClick={() => setRevision((n) => n + 1)}
        >
          <RefreshCw size={16} />
        </button>
      </div>
      {error && (
        <p role="alert" className="p-4 text-maroon">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status" className="p-5">
          Loading payments…
        </p>
      ) : !orders.length && !error ? (
        <p className="p-5 text-ink/60">No payments found.</p>
      ) : (
        orders.map((order) => (
          <details key={order.order_id} className="border-b p-4 last:border-0">
            <summary className="cursor-pointer">
              <span className="font-medium">{order.title}</span>
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                {order.test_mode && <strong className="text-amber-800">TEST</strong>}
                <span
                  className={`rounded-full px-3 py-1 ${order.status === 'paid' ? 'bg-green-50 text-green' : 'bg-cream text-ink'}`}
                >
                  {labels[order.status]}
                </span>
                <strong>
                  {displayMoney(order.amount, order.currency)} {order.currency}
                </strong>
                <span>{new Date(order.created_at).toLocaleDateString('en-IN')}</span>
                {!userId && <span>{order.customer_email}</span>}
              </span>
            </summary>
            <div className="mt-3 space-y-1 text-xs leading-6 text-ink/70">
              <p>Order: {order.order_id}</p>
              {order.payment_id && <p>Payment: {order.payment_id}</p>}
              {order.paid_at && <p>Confirmed: {new Date(order.paid_at).toLocaleString()}</p>}
              {order.refunded > 0 && <p>Refunded: {displayMoney(order.refunded, order.currency)}</p>}
              <button
                className="font-medium text-maroon"
                disabled={!!syncing}
                onClick={() => sync(order.order_id)}
              >
                {syncing === order.order_id ? 'Checking…' : 'Check with Razorpay'}
              </button>
            </div>
          </details>
        ))
      )}
      {(more || offset > 0) && (
        <div className="flex justify-between p-4">
          <button disabled={!offset} onClick={() => setOffset(offset - size)} className="disabled:opacity-40">
            Previous
          </button>
          <button disabled={!more} onClick={() => setOffset(offset + size)} className="disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </section>
  );
}
