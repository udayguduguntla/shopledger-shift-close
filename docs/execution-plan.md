# ShopLedger Shift Close execution plan

## Competition and workshop

The [official one-month challenge](https://www.geeksforgeeks.org/build-with-codex-access-code) requires a solo project by a workshop attendee, a public GitHub repository with commits and `AGENTS.md`, a Codex Evidence Pack covering stages and models, and a live URL or runnable release. The deadline is one month after the entrant’s workshop date. The [program page](https://www.geeksforgeeks.org/build-with-codex) advertises up to 50,000 invites. The number of competitive submissions is unverified. The [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) redirects to Google sign-in. Exact fields, format limits and upload requirements remain unverified.

The [workshop deck](https://codex-workshop.aridwave8.chatgpt.site/) teaches one ShopLedger ticket across a read-only architecture pass, `AGENTS.md` setup, and a characterization/reproduction/regression/fix sequence in a temporary copy. Its three options cover invoice/GST drift, order history/Khata, and stock/cancellation. Ticket 1 is the selected workshop exercise. The official contest separately calls for an original solo project. The workshop fix is the foundation for the proposed shift-close workflow. The [alternate starter deck](https://codex-by-geeksforgeeks.cheekyring256.chatgpt.site/) also describes a separate bug bounty. The one-month contest page governs this submission.

The linked workshop does not give eight named stages or a per-stage model table. The official page names the endpoints, Understand and Automate. The middle labels below follow the sequence reported by [a participant](https://www.linkedin.com/in/venkata-naga-gopi-ganesh-katuri-66998a332) and should be checked against any organizer materials supplied with the invitation. Model profiles below are recommendations for future Codex sessions. Pick an available Codex coding model in the session selector, and record the exact model and selected effort from the UI. Choose a smaller available coding model for mechanical documentation or release work only when it is exposed and suitable.

## Product proposition

A single-counter kirana shopkeeper closing the day needs to distinguish cash and UPI actually recorded from credit extended, credit payments received, and cancelled bills requiring follow-up. ShopLedger already exposes these events in different screens. Shift Close turns them into one date-based review with expected receipts, observed amounts and drill-down for discrepancies. Context for the receivables and record-keeping problem comes from published research on women-owned small enterprises in India. Local merchant validation is still needed, so demo results describe the fixture, with no claims about adoption or time saved. [IFC study](https://www.ifc.org/content/dam/ifc/doc/mgrt/opportunities-and-constraints-of-wvses-in-india.pdf#page=98)

### Priorities and requirements

| ID | Priority | Acceptance |
| --- | --- | --- |
| W1 | Workshop | Demonstrate the invoice/ledger mismatch on the unmodified starter. Add an independently asserted red regression and a minimal invoice fix. Preserve seed data. |
| P1 | Product | Select any valid trading date and see cash and UPI orders and Khata repayments separately from credit issued. Include pending orders explicitly. |
| P2 | Product | Compare reported cash and UPI receipts with user-entered amounts, including zero and one-paise discrepancies. Keep the comparison in the browser. |
| P3 | Product | Surface invoice inconsistencies and cancellations with order links. Record a cancellation date and restore physical stock while preserving reserved quantities. Explain that a cancelled payment may need a manual refund. |
| P4 | Product | Maintain invoice/ledger consistency after coupon and tax rule changes for newly created orders, while reading older orders without a destructive migration. |
| P5 | Release | Install from a lockfile, run with seeded sample data on loopback, and exercise the core scenario through the UI. Keep all tests isolated from the seed. |
| P6 | Evidence | Trace each stage to actual outputs, commands or tool use, tests and commits. Record known gaps and obtain permission before public release or submission. |

Optional work after P1–P6 is clean includes a short walkthrough video and a timed merchant usability check. The MVP is a single-process local demo with manually entered comparison amounts. Bank feeds, accounting exports, merchant onboarding, and multi-store hosting are outside the release scope.

## Lifecycle plan

| Stage | Coding model and effort recommendation | Tasks and suitable Codex capabilities | Exit evidence |
| --- | --- | --- | --- |
| 1. Understand | Full coding model, medium | Read the deck and GitHub rules. Trace browser → route → pricing/inventory/Khata → JSON → invoice/audit. Run the starter on localhost and observe the defect. Use browser and terminal. | Dated requirements and links, architecture map, baseline response and seed checksum, initial risk list. |
| 2. Plan | Full coding model, high | Set acceptance cases before implementation. Decide payment and cancellation semantics and the local persistence boundary. Map the judge’s experience to a repeatable scenario. | This plan, requirements IDs, risks, tests planned, and recorded scope decisions. |
| 3. Build | Full coding model, high | Preserve the source stack. Use `node:test` for the workshop regression, then share pricing, protect historical figures, fix stock/cancel consistency, and add the close report and UI. | Working diff in meaningful milestones. Seed retained. API, report and UI use the same definitions. |
| 4. Test | Full coding model, high | Run red/green checks, isolated HTTP integration, negative inputs, cent-level math, historical dates, cash/UPI/credit, cancellation and browser flow. | Command outputs and before/after samples. Tests run with a scratch store and repeat after review fixes. |
| 5. Review | Full coding model, high | Inspect changed API boundaries, stored data and UI output for security and reconciliation correctness. Check dependencies and sample privacy. Use established audit tools. | Review notes with fixes and residual risks, exit codes and dependency audit status. |
| 6. Document | Smaller or full coding model, low/medium | Write setup, demo, constraints, `AGENTS.md`, evidence pack and requirement-to-result crosswalk. | Judge can start from README and follow a test or artifact for every material claim. |
| 7. Ship | Full or smaller coding model, medium | Verify clean install/run from a staging copy, package a runnable release and check contents. Prepare publication and form checklist. | Versioned ZIP or deployed link, fresh-start smoke results, SHA-256 and exact public steps pending approval. |
| 8. Automate | Full coding model, medium | Add CI to run the same tests, verify fixture isolation and package the tested source on demand or tag. | Local reproduction and workflow definition. Record hosted run only once observed. |

## Judging plan

| Criterion | Marks | What a judge should see |
| --- | ---: | --- |
| Lifecycle coverage and depth | 30 | Eight short stage entries with one decision, result, and verifiable artifact each. |
| Codex capability use and fit | 25 | Repository mapping, patch review, terminal runs, browser proof and automation linked to decisions. |
| Model and reasoning-effort discipline | 20 | Actual settings captured next to each task. Explain why a difficult correctness review deserves deeper reasoning than a mechanical documentation pass. |
| Working result and engineering craft | 15 | A reproducible mixed-payment shift, explainable discrepancies, real regression tests, and runnable release. |
| Problem worth solving and originality | 10 | Show the difference between invoiced, collected, credited and reversed in one close. Credit the starter and demonstrate the new workflow. |

The local review target is a two-minute demo with a historical seeded day, a fresh mixed-GST sale, one Khata payment and a cancellation followed by shift close. Final public delivery needs entrant approval and a verified form.
