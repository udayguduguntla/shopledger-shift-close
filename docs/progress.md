# Development progress

Local resume log. See [the plan](execution-plan.md) and [evidence pack](codex-evidence-pack.md).

| Stage | State | Verified checkpoint |
| --- | --- | --- |
| Understand | Complete locally | Reviewed the requested deck through its last slide, official rules, public starter, and baseline app. Google sign-in gates form questions. |
| Plan | Complete locally | Ticket 1, shift close, and eight acceptance gates recorded. |
| Build | Complete locally | Restored upstream history at `68c85a9`, fixed the workshop invoice in `932bdfe`, and built Shift Close in `5b53da8`. |
| Test | Complete locally | Baseline 7/8 mismatches fell to 0/8. 13 automated tests passed. Verified the checkout, Khata and close flow in the browser. |
| Review | Complete locally | Reviewed stock reversal, date sorting, historical invoice pricing, data persistence, browser output, and export config. Registry audit returned zero advisories. |
| Document | Complete locally | README, architecture, agent instructions, verification, evidence and entry copy are ready. |
| Ship | Local release | Build `dist/ShopLedger-0.9.0.zip` from the committed tree. Package and releases should be shared only with publication approval. |
| Automate | Local commands verified | CI runs clean install, tests, seed check and npm advisories. Manual runs also package a source ZIP and checksum. Hosted run remains pending. |

Workshop fixture SHA-256 is `5EB8A81A552CA87E4D0A1A5C78AE0312AF93E45CB70F490470A761460C141B09`. The extracted starter had no lockfile, test suite, README or Git metadata. The install generated the lockfile before application changes.

Resume with the [submission checklist](submission-checklist.md). The current blockers are the Google sign-in gate for the exact form fields, the participant’s workshop date and model settings, and explicit approval for any public release or submission.

## Live URL follow-up

The AWS candidate passed local Lambda adapter checks using a DynamoDB double. The AWS service console redirected back to Projects and CLI access did not complete. The deployment moved to Vercel Hobby, where the [public demo](https://shopledger-demo-two.vercel.app/) passed an unsigned-in smoke test and a browser check. All 14 local tests passed on the submission audit. The Vercel source changes still need to be included in the public repository. See [hosting notes](vercel-demo.md) and the [submission checklist](submission-checklist.md).
