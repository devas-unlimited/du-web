# Razorpay checkout

Use a fresh Razorpay test key pair. Revoke any credentials previously shared
in chat. Never put server credentials into `VITE_*` variables or source control.

1. Apply `supabase/migrations/20261228160000_payments.sql` to the connected project.
2. Add `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`
   to the Vercel project's
   server environment. Keep the existing `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. Redeploy after changing variables.
3. In Razorpay's test dashboard enable automatic capture. Webhooks are optional.
   Without `RAZORPAY_WEBHOOK_SECRET`, the webhook endpoint returns 404 and
   checkout verification and manual sync still work. For automatic updates,
   set a separate random `RAZORPAY_WEBHOOK_SECRET` on Vercel and create a webhook for
   `https://du-web-taupe.vercel.app/api/razorpay-webhook` (or your current
   production domain). Set the same webhook secret. Subscribe to
   `payment.captured`, `payment.failed`, `order.paid` and `refund.processed`.
4. In the admin offering or recording editor, open Pricing. Enter amounts in
   major units, e.g. `3500` or `19.95`. Blank disables that currency. Enable
   USD only if international payments are available on your Razorpay account.
   Both configured prices are selectable by the buyer; country is not inferred.
5. Sign in, complete a profile and use Razorpay's test checkout. Confirm the
   TEST payment in `/account` and `/admin/payments`. For refunds, use
   **Check with Razorpay** or verify the optional webhook. A failed or abandoned
   checkout does not count as a purchase. Use **Check with Razorpay** to
   reconcile an order if the browser closed before confirmation.

`npm run dev` serves the frontend only. Use `vercel dev` with local test
variables for the full stack. Run `node --test tests/payments.test.js` offline.

The browser receives only a public Razorpay key and an order created by the
backend. Razorpay handles card/UPI details. The server verifies the signature,
order, captured status, currency and exact amount before recording a payment.
Only admins can see other customers' transactions. Refunds are initiated in
Razorpay, not in this app. Staff must arrange session scheduling and recording
delivery; this integration does not distribute media or reserve attendance.

For real payments configure a separate live webhook and live key pair,
redeploy and confirm that test orders are excluded from fulfillment. Never
fulfill an order unless `test_mode = false` and `status = 'paid'`.
