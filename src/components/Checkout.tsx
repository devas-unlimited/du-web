import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { AccountContext } from '@/hooks/useAccount';
import { CheckoutError, pay } from '@/lib/payments';
import { displayMoney, minorUnits, type Currency } from '@/lib/money';
import type { PaymentOrder } from '@/lib/supabase';

type Props = { kind: PaymentOrder['item_kind']; id: string; slug: string; inr: string; usd: string };

export default function Checkout({ kind, id, slug, inr, usd }: Props) {
  const user = useContext(AccountContext);
  const navigate = useNavigate();
  const prices = { INR: minorUnits(inr, 'INR'), USD: minorUnits(usd, 'USD') };
  const [currency, setCurrency] = useState<Currency>(prices.INR ? 'INR' : 'USD');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const amount = prices[currency];
  if (!amount) return <p className="mt-6 text-sm font-medium text-ink/60">Not yet available for purchase</p>;

  function signIn() {
    sessionStorage.setItem('checkout-return', `/${kind === 'offer' ? 'what-we-offer' : 'shop'}/${slug}`);
    navigate('/account');
  }
  async function checkout() {
    if (!user) return signIn();
    if (!amount || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await pay(kind, id, currency, amount);
      if (!result) setMessage('Checkout closed. If you were charged, check your payment history.');
      else {
        setComplete(true);
        setMessage(
          result.status === 'paid'
            ? result.test
              ? 'Test payment confirmed. No real charge.'
              : 'Payment confirmed.'
            : 'Payment not confirmed. Check your payment history before retrying.',
        );
      }
    } catch (error) {
      if (error instanceof CheckoutError && [401, 428].includes(error.status)) return signIn();
      setMessage(
        error instanceof CheckoutError ? error.message : 'Check your payment history before retrying.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-6 border-t border-ink/10 pt-5">
      {!complete && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {prices.INR && prices.USD ? (
            <select
              aria-label="Payment currency"
              value={currency}
              disabled={busy}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="max-w-full rounded-xl border bg-cream px-3 py-3 text-sm"
            >
              <option value="INR">India · {displayMoney(prices.INR, 'INR')}</option>
              <option value="USD">International · {displayMoney(prices.USD, 'USD')} USD</option>
            </select>
          ) : (
            <strong className="font-serif text-3xl text-green">
              {displayMoney(amount, currency)} {currency}
            </strong>
          )}
          <button
            onClick={checkout}
            disabled={busy || user === undefined}
            className="inline-flex items-center gap-2 rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white hover:bg-maroon-dark disabled:opacity-60"
          >
            <LockKeyhole size={16} />
            {busy ? 'Processing…' : !user ? 'Sign in to pay' : `Pay ${displayMoney(amount, currency)}`}
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}{' '}
          <Link className="text-maroon underline" to="/account">
            My account
          </Link>
        </p>
      )}
    </div>
  );
}
