# Verification report

Local run on 25 December 2026 using Windows, Node `v24.16.0`, npm `11.13.0`, Express `4.22.3` and body-parser `1.20.9`.

| Check | Observed result |
| --- | --- |
| Starter setup | Initial `npm start` failed because no dependencies were installed. After installation, home, products, customers, GST reconciliation and invoice #1002 returned HTTP 200. Starter `npm test` exited 1 with no test script. |
| Workshop characterization | `node --test test/invoice.test.js` initially passed both current-behavior checks. The correct-total and capped-promo regressions then failed on the unchanged code. |
| Workshop corrected result | Both regressions and the original correct 18% fixture passed. The seed audit moved from 7/8 mismatches and ₹612.01 summed absolute total delta to 0/8 and ₹0.00. |
| Seed invoice #1002 | Starter print showed ₹1,083.24 and GST ₹183.60. Corrected print showed ₹963.90, GST ₹45.90, discount ₹102.00 and no discrepancy notice. |
| Orders and settlements | The supplied characterization checks passed 7/7 against a temporary archive of the upstream starter. Assertions for deliberately corrected behavior were updated to pin chronological filtering, numeric settlement accumulation, and malformed amount rejection. |
| `npm test` | 13/13 tests passed. Coverage includes a loopback HTTP scenario using scratch data, preview/checkout/invoice agreement, stored rates, malformed inputs, last sellable unit, duplicate SKU demand, repeated cancellation, Khata reversal, historical dates, and rounding. |
| Browser | Placed an order with 5%, 12% and 18% GST, a UPI order, a pending Khata order, a ₹20.15 UPI repayment and a cancelled cash order. Confirmed order #1009 at ₹1,207.08 and a ₹0.01 short result in Shift Close. Selected 5 January 2022 and confirmed legacy UPI of ₹963.90. Repeated the receipt comparison from `npm run demo`. |
| Browser console | No warnings or errors were returned for the displayed demo page. The viewport override did not take effect, so narrow-screen behavior remains unverified. |
| `npm audit --omit=dev --audit-level=high` | npm returned `found 0 vulnerabilities` for the installed lockfile. This is a dependency advisory result. App defense checks included output escaping, scoped export, body validation and storage isolation. |
| Loopback timing smoke check | 60/60 successful sequential requests on the demo fixture. Median 2.51 ms, p95 3.71 ms, max 52.38 ms. This run measures a small local dataset. |

The starter `data/db.json` SHA-256 was `5EB8A81A552CA87E4D0A1A5C78AE0312AF93E45CB70F490470A761460C141B09` before and after the runs. The workshop lockfile hash, generated during baseline dependency setup, also stayed stable across the scoped invoice change. The release lockfile then received the package version and Node engine metadata.

## Review decisions

- Legacy invoice totals are reconstructed from order lines and the historical calculation. New orders store the original pricing breakdown. The reconciliation test changes the live config and checks that a previously created invoice renders identically.
- Date filtering uses ISO comparison keys and India trading dates. Old display dates remain readable. New cancellations retain their previous fulfillment state for earlier shift reports.
- Checkout and Khata updates are synchronous within a single process and saved through one atomic file replacement. Reviewers should use the packaged app locally. Multiple processes, bank reconciliation, authentication for wider hosting, and recovery from historical data corruption are outside this release.

## Browser evidence

- [Starter mismatched invoice #1002](../evidence/screenshots/invoice-baseline.jpg)
- [Corrected totals for invoice #1002](../evidence/screenshots/invoice-corrected.jpg)
- [New invoice with three GST rates](../evidence/screenshots/invoice-mixed-rates.jpg)
- [Shift Close comparison and cancellation](../evidence/screenshots/shift-close.jpg)

The [red/green regression replay](../evidence/test-results/invoice-red-green.txt) compares a temporary upstream archive with the release code. The [full test output](../evidence/test-results/node-test.txt) records the automated run.
