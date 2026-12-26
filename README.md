# ShopLedger Shift Close

[Open the public ShopLedger Shift Close demo](https://shopledger-demo-two.vercel.app/) ? [Codex Evidence Pack](docs/codex-evidence-pack.md)

The workshop starter is [JayanGupta/ShopLedger](https://github.com/JayanGupta/ShopLedger). This public copy preserves the development sequence with anonymized sample records and the old admin value removed. See the [commit map](docs/publication-history.md).

Close a kirana shop’s trading day by checking cash and UPI receipts against orders and Khata repayments. See credit issued, GST billed, pending dispatches, and cancelled or inconsistent invoices in the same review.

![Shift Close showing matched cash, a one-paise UPI difference, and a cancelled bill verification notes](docs/verification.md)

## Run the demo

Install [Node.js 24](https://nodejs.org/) and run these commands from the extracted release or repository root.

```sh
npm ci
npm run demo
```

Open the printed local URL. Enter **1207.08** for observed cash and **692.14** for observed UPI. Cash matches and UPI shows **₹0.01 short**. Open **Invoice #1009** to see the ₹123 discount and its 5%, 12% and 18% GST lines. In **Needs review**, order **#1012** is cancelled and marked for refund review. The three active orders include a pending Khata invoice for **₹165.20**, and the UPI receipts include a **₹20.15** Khata repayment. Stop the demo with Ctrl+C. Each launch uses a fresh local database.

For a persistent working copy, run `npm start` and open [ShopLedger on localhost](http://127.0.0.1:3000). Select **Shift Close** to view today, **Latest activity** for the most recent seeded day, or choose a date. The seed contains order #1002 on **5 January 2022**, which reconciles to **₹963.90** with **₹45.90 GST**. The server copies the fixture to `.shopledger/db.json` on first access. Back up that working file before moving or replacing it.

## What goes into a close

| Item | Treatment |
| --- | --- |
| Cash and UPI | Active orders and repayments received in that channel. Cash and UPI comparison inputs stay in the current browser view. |
| Khata | New credit stays separate from receipts. A repayment counts once in its payment channel and is also included in the credit collected summary. |
| Pending dispatch | A bill counts when created and is labelled pending until its status changes. |
| Cancellation | A same-day cancellation leaves expected receipts and appears under review. A later cancellation appears on its own date and preserves the original day’s sale. Refunds are handled manually. |
| GST | A new invoice keeps its original pricing breakdown. The audit compares it with the ledger. Older invoices are reconstructed from the stored line items and starter pricing rules. |

Amounts are INR. Trading dates use India Standard Time. This is a single-process, loopback application for local evaluation. The close does not cover opening drawer float, cash expenses, partial refunds or imported bank transactions. Demo tax rules come from the workshop fixture.

## Verify and develop

```sh
npm test
npm audit --omit=dev --audit-level=high
```

- `server.js` wires Express routes to domain modules. `lib/pricing.js` computes bill totals, `lib/invoice.js` renders the invoice, and `lib/shift-close.js` builds the daily report. The browser reads the report from `GET /api/reports/shift-close?date=YYYY-MM-DD`.
- The default port is `3000`. To change config, copy `.env.example` to `.env` and run `node --env-file=.env server.js`. The demo always binds to a free loopback port.
- The administrator export is off when `SHOPLEDGER_ADMIN_KEY` is empty. When enabled, it requires an `Authorization: Bearer` header. Treat exported working data as confidential.
- Tests use temporary storage. Use `SHOPLEDGER_DB` to open a copy of an existing database without changing the fixture. Only one process should write to a given database file.

## Project evidence

- [Execution plan and judging rubric](docs/execution-plan.md)
- [Codex Evidence Pack](docs/codex-evidence-pack.md)
- [Verification report](docs/verification.md)
- [Submission checklist and entry copy](docs/submission-checklist.md)
- [Progress tracker](docs/progress.md)
- [AWS Free plan deployment and live verification](docs/aws-deployment.md)

The project builds on the [ShopLedger workshop starter](https://github.com/JayanGupta/ShopLedger) at `68c85a9`. This version adds the shift-close workflow, checkout price snapshots, date and payment validation, cancellation accounting, regression tests, and a repeatable demo.
