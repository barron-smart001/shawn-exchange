# Shawn-exchange

## Project Overview

Shawn-exchange is a modern, secure, and scalable web-based investment and affiliate platform where users can register, activate their accounts through a verified deposit, access platform features, participate in affiliate activities, track referrals, and manage their financial transactions.

The goal is to build a complete production-quality platform with a premium user experience, reliable backend architecture, accurate financial records, and a comprehensive administrative dashboard.

This is not just a frontend project. All major features must be connected to a functional backend.

---

## 1. Development Instructions for Codex

You are the lead full-stack engineer responsible for developing Shawn-exchange.

Before writing or modifying code:

1. Inspect the entire existing project structure.
2. Identify the current framework, dependencies, styling system, routing configuration, and existing components.
3. Understand the existing UI and preserve its visual identity.
4. Identify implemented features and incomplete functionality.
5. Review the existing database and backend configuration, if available.
6. Create a development roadmap before implementing major features.

### Important Rules

- Do not rebuild the project from scratch.
- Do not replace existing technologies without a strong technical reason.
- Do not unnecessarily modify working components.
- Do not introduce duplicate components or conflicting dependencies.
- Do not use fake functionality when real backend integration is required.
- Do not hardcode financial balances or transaction results.
- Do not expose secret keys or sensitive credentials in frontend code.
- Maintain a clean, scalable, reusable codebase.
- Work incrementally and verify each feature before proceeding.
- Keep the existing design consistent across all pages.
- Never mark a feature complete until its functionality has been tested.

If something is unclear, inspect the existing code before making assumptions.

---

## 2. Platform User Roles

Shawn-exchange will have two primary roles.

### User

A registered customer who can:

- Create an account.
- Sign in and sign out.
- Verify their account.
- Activate their account through the required payment.
- Access their dashboard after successful activation.
- View available platform packages or opportunities.
- Participate in the affiliate programme.
- Generate and share referral links.
- Track referred users.
- View commissions and earnings.
- Manage their wallet.
- View deposit and withdrawal history.
- Submit withdrawal requests where eligible.
- Manage their profile and account settings.

### Administrator

An authorized administrator who can:

- Access the administrative dashboard.
- View platform statistics.
- Manage registered users.
- View user account statuses.
- Review and verify payment records.
- Manage account activation.
- Manage affiliate activities.
- Monitor referrals and commissions.
- Review withdrawal requests.
- Manage platform packages and opportunities.
- View transaction records.
- Manage platform settings.
- Suspend or restrict accounts when necessary.
- Maintain administrative audit records.

Administrative permissions must be enforced on the backend, not just hidden in the frontend.

---

## 3. Authentication & Account Management

Implement a secure authentication system.

Required functionality:

- User registration.
- Login.
- Logout.
- Email verification.
- Password reset.
- Session management.
- Protected routes.
- Role-based access control.
- Account status management.

### Account Statuses

Support clearly defined account states:

- Pending Verification
- Pending Activation
- Active
- Suspended
- Restricted

Users who have not completed the required activation process must not access protected earning and affiliate features.

The backend must verify account status on every protected request.

---

## 4. Account Activation & Payment System

Account activation requires a specified payment.

Implementation requirements:

1. Generate a unique payment reference.
2. Initialize payment securely through the payment provider.
3. Redirect the user to the payment checkout.
4. Receive and verify payment confirmation through a trusted server-side mechanism.
5. Validate the payment reference, amount, currency, and transaction status.
6. Update the payment record.
7. Activate the user's account only after successful verification.
8. Display the correct activation status on the dashboard.

### Payment Rules

- Never activate an account based only on a frontend success response.
- Never trust payment information supplied by the browser.
- Prevent duplicate payment processing.
- Store every payment attempt.
- Support pending, successful, failed, and refunded payment states.
- Maintain transaction references.
- Ensure payment processing is idempotent.

Use the payment provider already configured in the project. Do not introduce another payment provider without approval.

---

## 5. User Dashboard

The dashboard is the main workspace for registered users.

It should display real information retrieved from the backend.

Required modules:

- Account activation status.
- Wallet balance.
- Available balance.
- Total deposits.
- Total withdrawals.
- Affiliate commissions.
- Referral statistics.
- Recent transactions.
- Available opportunities or packages.
- Account notifications.

All dashboard figures must be calculated from verified database records.

Do not use static values as permanent financial information.

---

## 6. Affiliate & Referral System

Build a functional referral system.

Required functionality:

- Generate a unique referral code for each eligible user.
- Generate referral URLs.
- Track referral registrations.
- Associate referred users with their original referrer.
- Track referral activation status.
- Calculate commissions according to administrator-configured rules.
- Maintain commission transaction records.
- Display referral statistics.
- Prevent self-referrals.
- Prevent duplicate commission payments.

Commission calculations must happen on the backend.

Do not assume that a referral automatically qualifies for a commission. Qualification must follow the configured affiliate rules.

---

## 7. Wallet & Financial Transactions

Implement a reliable wallet system.

Required functionality:

- Display wallet balances.
- Record deposits.
- Record withdrawals.
- Record commissions.
- Display transaction history.
- Display transaction details.
- Track transaction statuses.

### Transaction Types

- Deposit
- Withdrawal
- Affiliate Commission
- Investment Allocation, if applicable
- Refund
- Adjustment

### Transaction Statuses

- Pending
- Processing
- Successful
- Failed
- Reversed

Financial transactions must be stored as immutable ledger entries wherever possible.

Use database transactions or equivalent atomic operations when updating balances.

Never calculate a user's balance from frontend state.

Every balance change must have an associated transaction record and an auditable source.

---

## 8. Withdrawal Management

Users should be able to submit withdrawal requests when eligible.

Required functionality:

- Withdrawal request form.
- Minimum and maximum withdrawal limits.
- Available balance validation.
- Withdrawal destination management.
- Request status tracking.
- Withdrawal history.
- Administrative review.
- Approval or rejection.
- Transaction records.

Do not deduct funds twice or allow concurrent requests to spend the same available balance.

Use a secure reservation or ledger-based approach for pending withdrawals.

---

## 9. Administrative Dashboard

Build a separate, protected administrative workspace.

Required sections:

### Overview

- Total registered users.
- Active accounts.
- Pending activations.
- Total verified deposits.
- Pending withdrawals.
- Affiliate commissions.
- Recent platform activity.

### User Management

- User directory.
- Search and filtering.
- User profiles.
- Account statuses.
- Activation history.
- Account restrictions.

### Payments

- Deposit history.
- Payment references.
- Payment statuses.
- Verification records.
- Failed payment records.

### Affiliate Management

- Referral records.
- Referral performance.
- Commission records.
- Commission configuration.

### Withdrawals

- Withdrawal requests.
- Request details.
- Approval and rejection actions.
- Payment references.

### Platform Settings

- Activation fee configuration.
- Affiliate commission rules.
- Withdrawal limits.
- Platform configuration.

All administrative actions must be authorized and recorded.

---

## 10. Database & Backend Architecture

Design the database around data integrity, security, and scalability.

Potential database entities:

- profiles
- user_roles
- activation_payments
- payment_events
- wallets
- wallet_transactions
- affiliate_referrals
- affiliate_commissions
- withdrawal_requests
- investment_packages (if applicable)
- investment_records (if applicable)
- notifications
- platform_settings
- admin_audit_logs

These are proposed logical entities, not instructions to blindly recreate existing tables.

Inspect the existing database before creating or modifying schemas.

### Database Requirements

- Use appropriate foreign keys.
- Add indexes to frequently queried fields.
- Enforce unique payment references.
- Enforce unique referral codes.
- Apply appropriate database constraints.
- Protect user-owned records.
- Prevent unauthorized access to financial data.
- Implement appropriate row-level security where supported.

Never allow users to read or modify another user's private financial records.

---

## 11. Security Requirements

Security is a core requirement.

Implement:

- Secure authentication.
- Server-side authorization.
- Role-based permissions.
- Protected administrative routes.
- Payment verification.
- Input