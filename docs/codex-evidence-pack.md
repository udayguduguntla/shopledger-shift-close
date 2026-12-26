# Codex Evidence Pack

**ShopLedger Shift Close** helps a kirana operator reconcile the day’s expected cash and UPI, Khata receivables and invoice problems. The original ShopLedger workshop app and upstream history are credited at `68c85a9`. The contest extension is the date-based close with counted-amount comparison, historical billing stability and a runnable demo.

## Stage trace

| Stage | Codex work and capability actually used | Evidence |
| --- | --- | --- |
| Understand | Used web research and the in-app browser to read the primary rules and workshop. Read the workspace and traced checkout, invoices, reports, inventory and Khata. Used live HTTP reads to establish the baseline. | [Workshop map](architecture.svg), [requirements](execution-plan.md), [baseline report](verification.md) and commit `08c0026`. |
| Plan | Turned the judging rubric and observed bug into acceptance cases, selected the invoice workshop ticket, and defined one differentiating shift-close workflow. | [P1–P6 and stage gates](execution-plan.md) and `08c0026`. |
| Build | Used workspace patches and terminal checks to share invoice pricing, store checkout snapshots, fix stock and ledger invariants and implement the shift-close API and browser view. | Workshop fix `932bdfe` and extension `5b53da8`. |
| Test | Ran characterization and red/green assertions in Node, isolated Express tests, browser interactions, an audit, and a loopback timing check. | [Verification results and captures](verification.md), [tests](../test). |
| Review | Reviewed request handling, HTML rendering, lost-write boundaries, and route/store semantics. Removed the hardcoded export key from the current tree, set loopback defaults, and addressed stale preview and double-click behavior. | [Review decisions](verification.md) and `5b53da8`. |
| Document | Wrote judge setup, requirements, architecture, evidence, submission and agent guidance around the actual artifact. | [README](../README.md), [AGENTS](../AGENTS.md), and [entry checklist](submission-checklist.md). |
| Ship | Prepared the v0.9.0 source release and published a sanitized interactive demo on Vercel Hobby after the AWS console and CLI access attempts failed. Verified public HTTPS without signing in and opened Shift Close in the browser. | [Public demo](https://shopledger-demo-two.vercel.app/), [hosting notes](vercel-demo.md), and [demo evidence](../evidence/screenshots/shift-close.jpg). |
| Automate | Authored a GitHub Actions workflow for clean install, the scratch-store test suite, dependency advisories, and an optional committed-source ZIP artifact. | [Workflow](../.github/workflows/verify.yml). Its local equivalents were run. Hosted GitHub Actions evidence is pending publication. |

## Prompts and settings

The initiating Codex conversation requested a proper plan covering the pasted workshop and contest brief, online research, and a competitive approach. Actual excerpts from the attached instruction include “Understand and extract” the workshop requirements, “Attempt to run the existing application and establish a baseline,” “Do not stop after creating the plan. Proceed with implementation,” and “Never claim that a particular model, reasoning effort, capability, or tool was used unless it was actually used.” Keep this conversation as the authoritative prompt record. Workshop checkpoint prompts were consulted, with the local ticket exercise tracked through terminal runs and Git.

All recorded work here took place in one Codex desktop conversation using workspace file reads and patches, shell and Git, web research, and browser automation. Exact model selector label and reasoning-effort setting were not observed, and no model or effort changes were made by this session. The per-stage effort suggestions in the plan describe proposed choices for future tasks. For submission, attach the desktop settings or session export if it displays the actual values. If a separate pre-submission review is run, capture its settings before starting and record its findings and follow-up commit independently.

## Rubric self-assessment

| Official criterion | Marks | Evidence and gap |
| --- | ---: | --- |
| Lifecycle coverage and depth | 30 | Eight traceable outputs and a browser-verified local release workflow. Hosted automation evidence is pending. |
| Codex capability use and fit | 25 | The web verified rules, terminal proved regressions, and the browser validated the judge-facing flow. Each capability has an observable output. |
| Model and reasoning-effort discipline | 20 | The plan explains when to use deeper reasoning. The actual model and effort settings need participant-side capture. |
| Working result and engineering craft | 15 | Reproducible seeded demo, 14 passing tests, and an unsigned-in smoke test covering live checkout, invoices, Khata, cancellation, reset and session isolation. Responsive viewport verification remains open. |
| Problem worth solving and originality | 10 | Checkout, credit, repayments and cancellations are reconciled in one local workflow. Originality is in the shift-close extension. Merchant field validation remains open. |

No numeric self-score is assigned. The official rubric and deliverables are published by GeeksforGeeks. [Challenge rules](https://www.geeksforgeeks.org/build-with-codex-access-code)
