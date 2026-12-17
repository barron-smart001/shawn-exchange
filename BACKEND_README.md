# Shawn-exchange backend guide

This is the step-by-step backend plan for this project. It is deliberately written for a first-time backend developer. Follow the sections in order. Do not skip the payment rules: money must be decided by the server, never by a button in the browser.

> **Current project state:** this repository is a Vite/React frontend only. It has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` placeholders, but it does not yet contain a Supabase project, database migrations, Edge Functions, payment credentials, or a backend API. The screens currently use demo state only.

## 1. What we are building

Use this simple architecture:

```text
React browser
   |  Supabase Auth / safe public reads
   v
Supabase project (Postgres + Auth + Storage)
   |  authenticated server calls
   v
Supabase Edge Functions
   |  secret-key requests only
   v
Paystack checkout + Paystack webhook
```

Flutterwave can be added later through the same pattern, but begin with **one provider: Paystack**. One working, tested payment flow is much safer than two half-finished ones.

The browser may ask to start a payment and may show its status. It must never set a payment to successful, activate an account, increase a balance, calculate commission, approve a withdrawal, or use a secret key.

## 2. Important words, in plain English

| Word | Meaning |
| --- | --- |
| User | A person using the app. |
| Auth user | The user record Supabase Auth creates when someone signs up. |
| Profile | The app's extra information about that user: name, role, status and referral code. |
| Server / Edge Function | Protected code that runs away from the browser. This is where money decisions happen. |
| Payment provider | The company that collects money, for example Paystack. |
| Webhook | A message sent directly from Paystack to our server after a payment changes. Treat this as the important payment notification. |
| Ledger | An append-only list of money movements. Think of it as a bank statement: add correcting entries; do not silently edit old ones. |
| Idempotent | Safe to receive twice without doing the money action twice. Webhooks often arrive more than once. |
| RLS | Row Level Security. Database rules that stop one user from reading another user's records. |

## 3. Before writing backend code

1. Create a Supabase project for **development**, not production.
2. In Supabase Authentication, set the site URL to `http://localhost:5173` and add the same URL as a redirect URL for development.
3. Copy the project URL and anon key to `.env.local` (not `.env.example`):

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   VITE_APP_URL=http://localhost:5173
   ```

4. Install the frontend client when it is time to connect the UI:

   ```powershell
   npm install @supabase/supabase-js
   ```

5. Install the Supabase CLI, log in, then initialise and link the project. Use the current official Supabase CLI instructions for the exact install command for your machine.
6. Create a **Paystack test account** first. Do not use live keys while learning.
7. Put server secrets in Supabase Edge Function secrets, never in a Vite variable and never in Git:

   ```powershell
   supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx
   supabase secrets set PAYSTACK_WEBHOOK_SECRET=your_webhook_secret_if_used
   supabase secrets set APP_URL=http://localhost:5173
   ```

`VITE_` variables are sent to every visitor's browser. Therefore a value named `VITE_PAYSTACK_SECRET_KEY` would be a serious security bug.

## 4. Build order — do this one small piece at a time

1. Set up Supabase Auth and profiles.
2. Add database tables, constraints, indexes and RLS.
3. Build registration, sign-in, sign-out and the “who am I?” profile query.
4. Build one protected endpoint that returns the dashboard summary.
5. Build activation payment initialization.
6. Build, expose and test the Paystack webhook.
7. Only after webhook tests work, enable account activation and referral commission.
8. Build the wallet ledger and withdrawal reservation flow.
9. Build admin controls and audit logs.
10. Test failure cases before switching to live payment keys.

Keep every database change in a numbered migration such as `supabase/migrations/202612160001_initial_schema.sql`. Never make an important production database change only by clicking around the dashboard; the migration is the repeatable record of what exists.

## 5. Accounts, roles and statuses

Use Supabase Auth for passwords and sessions. Do **not** create a second password table.

Create a `profiles` row automatically when an Auth user is created. It should contain:

```text
id                 = same UUID as auth.users.id
email              = copied from Auth
first_name, last_name
role               = member | admin
account_status     = pending_verification | pending_activation | active | suspended | restricted
referral_code      = unique code owned by the user
referred_by_user_id = optional profile ID
created_at, updated_at
```

The normal journey is:

```text
sign up -> pending_verification -> email verified -> pending_activation
        -> webhook confirms correct activation payment -> active
```

Suspended and restricted are admin-only decisions. Every function that exposes earnings, referrals, packages or withdrawals must read `account_status` from the database and reject non-active accounts. Hiding a menu item is not security.

### Registration with referrals

1. When a visitor opens `https://app.example.com/register?ref=ABC123`, save only `ABC123` temporarily in browser storage.
2. At sign-up, send that code to a protected `complete-profile` function.
3. The function looks up the code. If it does not exist, reject it or continue without a referrer according to product policy.
4. The function saves the referrer's user ID once. A user cannot refer themselves and cannot change their referrer later.
5. Generate referral codes server-side (for example random uppercase characters), retrying if a unique constraint reports a collision.

## 6. Database design

The following is a practical minimum. Adapt names only if you have a clear reason. Store all money in the smallest currency unit: **kobo for NGN**, so NGN 5,000.00 is stored as `500000`. Use `bigint`, not JavaScript floating-point values.

### Main tables

| Table | One row means | Key safety rule |
| --- | --- | --- |
| `profiles` | one app user | `id` references `auth.users`; referral code is unique |
| `user_roles` | a role assignment | only admins can change it |
| `activation_payments` | one attempt to activate | provider reference is unique |
| `payment_events` | one raw webhook/event receipt | provider event ID/hash is unique where available |
| `wallets` | one wallet per user/currency | user + currency is unique |
| `wallet_ledger_entries` | one immutable debit or credit | never update amount after posting |
| `affiliate_referrals` | referral relationship | referred user is unique |
| `affiliate_commissions` | one commission qualification | activation payment is unique |
| `withdrawal_requests` | one requested payout | funds are reserved once |
| `platform_settings` | admin-controlled values | no frontend writes |
| `admin_audit_logs` | admin action history | append only |

### Essential columns

```text
activation_payments
  id UUID primary key
  user_id UUID references profiles(id)
  provider text                 -- 'paystack' now
  provider_reference text unique
  provider_transaction_id text unique nullable
  amount_minor bigint check (amount_minor > 0)
  currency char(3)              -- e.g. 'NGN'
  purpose text                  -- 'account_activation'
  status text                   -- initialized | pending | successful | failed | refunded
  checkout_url text nullable
  verified_at timestamptz nullable
  created_at timestamptz

wallet_ledger_entries
  id UUID primary key
  wallet_id UUID references wallets(id)
  direction text                -- credit | debit
  amount_minor bigint check (amount_minor > 0)
  entry_type text               -- deposit | commission | withdrawal_hold | withdrawal_paid | refund | adjustment
  status text                   -- pending | posted | reversed
  source_type text              -- activation_payment | withdrawal_request | admin_adjustment
  source_id UUID
  idempotency_key text unique
  created_at timestamptz
```

Use database `CHECK` constraints for allowed statuses, `NOT NULL` for required data, foreign keys for links, and indexes on `user_id`, `status`, `provider_reference`, and `created_at`. Add a unique constraint on `affiliate_commissions.activation_payment_id` so an activation can never make two referral commissions.

### RLS rules in human language

- A member can read only their own profile, payments, wallet, ledger entries, referrals and withdrawal requests.
- A member can create only an allowed withdrawal request for themselves; the database function, not the browser, reserves money.
- A member cannot directly insert successful payments, ledger entries, commissions, platform settings, roles or audit logs.
- An admin can read and manage operational records only after a server-side admin-role check.
- Edge Functions use the service-role key only on the server. That key bypasses RLS and must never leave the server.

Start with RLS enabled on every public table. Test with two different ordinary users: user A must get zero rows for user B's records.

## 7. Backend functions and their jobs

Create small Edge Functions rather than putting all logic in one huge file.

| Function | Who calls it | Job |
| --- | --- | --- |
| `complete-profile` | signed-in user | saves names and one valid referral code |
| `dashboard-summary` | signed-in user | returns verified profile, balances, counts and recent activity |
| `create-activation-payment` | verified, pending-activation user | creates local payment record and asks Paystack for checkout URL |
| `paystack-webhook` | Paystack only | verifies signature and records/processes payment event |
| `verify-activation-payment` | signed-in user or scheduled retry | asks Paystack for the latest state; it does not trust the browser |
| `request-withdrawal` | active user | validates balance and atomically reserves it |
| `review-withdrawal` | admin | approves/rejects with an audit record |
| `admin-*` | admin | user/status/settings/payment administration |

Every authenticated function begins by reading the bearer token, finding the user, and loading their profile. Every admin function checks the role in the database. Do not accept `userId`, `role`, `amount`, or `isAdmin` from the browser as truth.

## 8. Activation payment: the exact safe flow

Assume the activation fee and currency live in `platform_settings`; the browser does not send the amount.

```text
1. User presses “Continue with Paystack”.
2. Browser calls create-activation-payment with the logged-in session.
3. Server checks email verification and pending_activation status.
4. Server reads activation fee from database settings.
5. Server creates local payment row: status=initialized, unique reference.
6. Server calls Paystack Initialize Transaction using its secret key.
7. Server saves checkout URL/reference and returns checkout URL.
8. Browser redirects user to that URL.
9. Paystack sends webhook to paystack-webhook.
10. Server verifies webhook signature, then asks Paystack to verify the reference.
11. Server compares provider reference, success status, amount, currency and expected user metadata.
12. In one database transaction, server marks payment successful, activates user, posts any allowed ledger/commission entries and records webhook event.
13. Browser returns to app and refreshes dashboard-summary. It does not activate anything itself.
```

The return URL can say “We are confirming your payment.” A successful-looking return page is **not proof of payment**. Webhook plus server verification is the proof.

### Create payment pseudocode

```ts
requireLoggedInUser()
profile = loadProfile(user.id)
require(profile.account_status === 'pending_activation')
require(user.email_confirmed_at != null)

settings = loadPlatformSettings()
reference = 'ACT_' + secureRandomString()
insert activation_payment(reference, user.id, settings.activation_fee_minor, 'NGN', 'initialized')

paystackResponse = POST https://api.paystack.co/transaction/initialize
  Authorization: Bearer PAYSTACK_SECRET_KEY
  { email: user.email, amount: settings.activation_fee_minor, reference,
    callback_url: APP_URL + '/payment/return', metadata: { user_id: user.id, purpose: 'account_activation' } }

if provider did not return authorization_url:
  mark local payment failed
  return safe error

save checkout URL
return { checkoutUrl: provider authorization_url }
```

Make the client send an `Idempotency-Key` header or request ID. If the user double-clicks, return the existing still-valid initialized payment instead of making another one.

### Webhook pseudocode

```ts
rawBody = await request.text()                 // do not parse/reformat before signature check
signature = request.headers.get('x-paystack-signature')
require(validHmacSha512(rawBody, PAYSTACK_SECRET_KEY) === signature)

event = JSON.parse(rawBody)
insert payment_events with unique provider event id/hash
if duplicate insert: return HTTP 200            // already handled safely
if event.event is not 'charge.success': return HTTP 200

verified = GET https://api.paystack.co/transaction/verify/{reference}
require(verified.status === 'success')

begin database transaction
  payment = lock activation_payments by provider_reference
  if payment.status === 'successful': commit and return 200
  require(verified.reference === payment.provider_reference)
  require(verified.amount === payment.amount_minor)
  require(verified.currency === payment.currency)
  require(payment.purpose === 'account_activation')
  update payment status = successful, verified_at = now()
  update profile status = active only if currently pending_activation
  create permitted referral commission once, if rules qualify
  create audit/ledger records with unique idempotency keys
commit
return HTTP 200
```

If any check fails, do not activate the user. Save enough safe diagnostic information for an admin to investigate, return a non-sensitive error, and alert the team.

### Paystack webhook setup and test

1. Deploy `paystack-webhook` over HTTPS.
2. Set its public URL in the Paystack dashboard's webhook setting.
3. Configure the signature check using Paystack's documented header and current signing process.
4. Use a Paystack test payment.
5. Confirm the event appears in `payment_events`, the payment changes exactly once, and the profile becomes active exactly once.
6. Send the same webhook twice. The second request must change nothing.
7. Change a test amount/reference/signature. The user must stay inactive.

For local webhook testing, use a secure tunnel approved by your team; never disable signature verification just because local testing is inconvenient.

## 9. Wallet, commissions and withdrawals

### Wallet balance

Do not store a balance that the frontend edits. The source of truth is posted ledger entries:

```text
available balance = posted credits - posted debits - active withdrawal reservations
```

If a cached `wallets.available_balance_minor` is added for speed, update it in the same database transaction as its ledger entry and periodically reconcile it against the ledger.

### Referral commission

Only create commission after a verified qualifying activation. In the same transaction that marks the activation successful:

1. Load the referred user's original referrer.
2. Check commission policy (enabled, rate/fixed amount, eligibility, anti-fraud rules).
3. Insert `affiliate_commissions` with unique `activation_payment_id`.
4. Insert a `credit` ledger entry with an idempotency key such as `commission:<activation-payment-id>`.
5. Create a notification.

Never calculate or credit commission from a referral-page click, a registration alone, or the frontend payment return URL.

### Withdrawal reservation

When an active user requests a withdrawal:

1. Validate amount, currency, payout destination ownership, minimum/maximum limits and account status on the server.
2. In one database transaction, lock that user's wallet/balance rows.
3. Calculate available balance again inside the transaction.
4. If enough money exists, create a `withdrawal_request` with `pending_review` and a `withdrawal_hold` debit/reservation entry with a unique idempotency key.
5. Commit. A second simultaneous request now sees the reserved balance and fails if funds are insufficient.
6. An admin approves or rejects it. Approval triggers payout through an approved provider workflow; rejection reverses/releases the hold with a new ledger entry. Both create audit logs.

Do not promise automated withdrawals until payout provider onboarding, identity checks, fraud controls, reconciliation and local legal requirements are complete. Start with manual admin review.

## 10. Admin actions

Admin pages are only the interface. The server must enforce every action and write an `admin_audit_logs` row:

```text
actor_admin_id | action | target_type | target_id | before_json | after_json | created_at
```

Examples: changing activation fee, suspending a user, approving/rejecting a withdrawal, manually adjusting a wallet, refunding a payment. Require a reason for sensitive actions, and never let an admin edit an old ledger amount. Post a clear compensating adjustment instead.

## 11. Connect the existing React screens

Replace the temporary `useState` authentication and dashboard values in `src/App.tsx` and `src/components/dashboard/MemberDashboard.tsx` only after the backend endpoints work.

1. Create `src/lib/supabase.ts` using only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Registration calls `supabase.auth.signUp`; show a “check your email” state.
3. Sign-in calls `supabase.auth.signInWithPassword`.
4. On app load, read the Supabase session, then call `dashboard-summary`.
5. The activation button calls `create-activation-payment`, then set `window.location.href` to the returned checkout URL.
6. On `/payment/return`, show a waiting state and poll/refetch `dashboard-summary` for a limited time. Show “pending confirmation” if the webhook has not arrived.
7. Render money from `amount_minor` with `Intl.NumberFormat`; never use floating point for calculations.
8. Sign-out calls `supabase.auth.signOut` and clears only local UI state.

## 12. Tests you must pass

### Normal cases

- A new person signs up, verifies email, pays the exact test activation fee, and becomes active once.
- An active person sees only their own dashboard, payment history and wallet entries.
- A qualified referrer gets exactly one commission.
- A valid withdrawal reserves funds once and an admin can approve or reject it.

### Safety cases

- Same webhook twice: no duplicate activation, ledger entry or commission.
- Fake browser request saying `status=successful`: no activation.
- Correct reference but wrong amount/currency: no activation.
- Bad webhook signature: no database change.
- Two browser tabs request the same withdrawal: funds cannot be overspent.
- Member attempts an admin endpoint or another user's record: forbidden.
- Suspended user attempts payment, referral or withdrawal action: forbidden according to policy.
- Provider is temporarily unavailable: payment stays pending/failed safely, with retry/reconciliation options.

Write automated tests for database functions and Edge Functions where possible. Keep a separate Paystack test checklist for manual end-to-end tests.

## 13. Production checklist

- [ ] Production Supabase project is separate from development.
- [ ] All tables have RLS enabled and tested with two ordinary users.
- [ ] Server secrets are stored only in deployment secrets.
- [ ] Live Paystack keys replace test keys only after tests pass.
- [ ] Webhook uses HTTPS and verifies each signature before processing.
- [ ] Payment verification compares reference, amount, currency, status and expected purpose.
- [ ] All financial writes use one atomic database transaction.
- [ ] Duplicate event/idempotency protection is tested.
- [ ] Error monitoring, secure logs, backups and database migration process exist.
- [ ] Admin actions are audited; admin accounts use strong authentication/MFA.
- [ ] Terms, privacy notice, support process, refund policy and applicable financial/payment/legal obligations have been reviewed for the countries served.
- [ ] A failed-payment and provider-outage reconciliation job/process exists.

## 14. Things never to do

- Never put secret/payment keys in `.env`, `.env.local`, source files or any `VITE_*` variable that is committed or sent to the browser.
- Never activate an account from a client-side “payment successful” message.
- Never accept amount, balance or role sent by the browser as truth.
- Never use `number`/decimal floating point for money logic.
- Never delete or silently rewrite ledger history to “fix” a balance.
- Never disable RLS in production because a query is inconvenient.
- Never deploy live payments without replay/duplicate-event tests and a manual reconciliation plan.

## 15. First small milestone

The first deliverable is not the whole dashboard. It is this tiny, complete vertical slice:

```text
sign up -> verify email -> sign in -> see pending activation -> initialize test payment
-> webhook verifies it -> account becomes active -> dashboard reads real active status
```

When that path works reliably, build referral commission, wallet history and withdrawals one at a time. This keeps the backend understandable and makes payment mistakes much less likely.
