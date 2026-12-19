# Supply and Service Copilot Ltd

Supply and Service Copilot Ltd is a single-store inventory, sales, and
receivables management application. It supports the daily operation of a
physical-goods business: stock control, direct and credit sales, returns,
invoicing, expenses, alerts, and performance reporting.

## Business Capabilities

- Manage products, costs, selling prices, quantities, and low
  stock thresholds.
- Record paid sales through cash, bank, or mobile money.
- Record unpaid sales as customer loans with an expected payment date and
  follow-up statement PDF.
- Process returns and restore returned items to stock.
- Produce sales invoices, proforma invoices, product catalogs, outstanding
  statements, and management reports in PDF format.
- Record operating expenses and calculate net performance.
- Notify users of loans that are due today or overdue.
- Give administrators control of users, stock adjustments, and analytics.

## Store

| Internal Key | Store | Document Address |
| --- | --- | --- |
| `store1` | Main Store | xxxxxxx |

The business runs a single store. Every record is still tagged with the store key `store1` and every query is scoped to it, so a second store can be added later by adding a key, label, and address in `lib/utils/constants.ts`. The admin store switcher and the user-management store picker only appear when more than one store is configured.

## Technology

| Area | Implementation |
| --- | --- |
| Web application | Next.js 16 App Router, React 19, TypeScript |
| Database | MongoDB with Mongoose |
| Input validation | Zod |
| UI | Tailwind CSS and local UI primitives |
| Authentication | JWT session cookie and bcrypt password hashing |
| Documents | PDFKit |
| Icons | Lucide React |

This repository uses the installed Next.js version's documentation in
`node_modules/next/dist/docs/` as the source of truth for framework
conventions.

## Architecture

The application follows the App Router server/client boundary:

- `app/(dashboard)/*/page.tsx` loads authenticated, store-scoped data on the
  server.
- `components/*` contains interactive managers for forms, filters, mutations,
  dialogs, and client refresh behavior.
- `app/api/**/route.ts` implements authenticated mutations, JSON queries, and
  PDF downloads.
- `lib/db/models` defines persisted business records.
- `lib/db/validators` validates API payloads.
- `lib/auth` manages sessions, access checks, and store resolution.
- `lib/pdf` renders printable business documents.
- `lib/utils` contains branch identity, numbering, formatting, and Kigali time
  handling.

For a detailed functional and technical reference, see [DOCUMENT.md](./DOCUMENT.md).

## Key Workflows

### Sales And Stock

A sale snapshots item name, SKU, unit, cost/base price, selling price, and line
total. Creating a sale decreases branch stock. Editing or deleting a sale
reconciles stock so inventory continues to reflect the recorded transactions.

### Customer Loans

An unpaid sale stores customer and expected-payment details. It remains a sale
for revenue and stock purposes, but appears in the Loans view until payment is
collected. Settling a loan records the payment method and removes outstanding
details. An administrator may delete an unpaid loan, which reverses the sale
and restores its stock.

### Returns

Returns add items back into branch stock and reduce revenue and gross profit in
reporting.

### Reporting

Reports combine sales, returns, inventory valuation, expenses, unpaid amounts,
and product movement. Financial dates are interpreted in Kigali time.

## Roles And Access

| Role | Typical Access |
| --- | --- |
| Admin | All operational screens, users, stock adjustments, analytics, reports, correction/deletion actions |
| Manager | Assigned-store daily operations and permitted invoice management |
| Staff | Assigned-store operational recording and viewing workflows |

All API requests resolve a permitted store from the authenticated session
before accessing operational data.

## Configuration

Create an environment configuration appropriate to the deployment. The
application reads:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs authentication sessions |
| `APP_URL` | Production password reset | Public HTTPS base URL for reset links |
| `GMAIL_USER` | Password reset email delivery | Gmail address used to sign in to SMTP and send mail |
| `GMAIL_APP_PASSWORD` | Password reset email delivery | Google app password for that account |

### Admin password recovery

Enable 2-Step Verification for the sending Gmail account, then generate a
[Google app password](https://myaccount.google.com/apppasswords) for this app.
If your account does not offer app passwords, see
[Google's eligibility guidance](https://support.google.com/accounts/answer/185833).
Keep the credentials in the ignored `.env.local` file and your hosting
provider's server environment. Never use your normal Google password here.

```dotenv
GMAIL_USER=youraccount@gmail.com
GMAIL_APP_PASSWORD=
APP_URL=http://localhost:3000
```

Fill in the app password, restart the server, and select **Forgot password?**
on the sign-in screen. Use the email of an active administrator. The link
expires after 30 minutes and can be used once. Requests return the same
confirmation for unknown addresses. Check server logs for SMTP errors if
delivery fails. For production, set `APP_URL` to the public HTTPS address
of the deployed app and allow outbound SMTP over TLS on port 465.

## Development

Install dependencies and run the local server:

```bash
npm install
npm run dev
```

Available commands:

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Project Structure

```text
app/
  (dashboard)/       Authenticated operational pages
  api/               JSON and PDF route handlers
components/          Interactive features and UI primitives
lib/
  auth/              Session and permission utilities
  db/                Models, validation, alerts, and database connection
  pdf/               Document generators
  utils/             Shared formatting and branch/time utilities
types/               Shared TypeScript contracts
public/              Static assets and branding
```

## Operational Invariants

- Every operational record belongs to a store, and store access must be
  checked before it is read or changed.
- Stock must never be reduced below zero.
- Paid sales store a payment method; unpaid sales store receivable details.
- Loan settlement does not alter stock because stock was deducted when goods
  were issued.
- Deleting a sale that is linked to an invoice is blocked until the invoice is
  addressed.
- Customer-facing PDFs must use the identity of the active branch.
