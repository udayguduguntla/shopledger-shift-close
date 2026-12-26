# Submission checklist

## Verify before publication

- [x] Local source and authentic upstream plus project commits.
- [x] `AGENTS.md`, setup, demo, testing report and traceable Evidence Pack.
- [x] Runnable v0.9.0 source ZIP with runtime prerequisites and checksum.
- [x] Local browser demo and before/after screenshots.
- [ ] Check the entrant’s workshop date and the personalized one-month deadline. The official page does not provide a single calendar deadline for all entrants.
- [ ] Confirm that a workshop-starter extension is accepted as the entrant's solo project if the signed-in form or invite specifies original-project restrictions beyond the public rules.
- [ ] Check contact-like values in the public upstream sample and visibility of committed author information before publication. The release uses the original public fixture and disposable demo records.
- [ ] Capture the actual model name and reasoning effort from the Codex UI or original session export, if available. Keep the real prompt record with it.
- [ ] With explicit approval, publish the entry’s GitHub repo or fork and release, retaining attribution and commits. Check repository, Evidence Pack and release links from a signed-out browser.
- [x] Publish the demo and verify it without a login. The [Vercel Hobby demo](https://shopledger-demo-two.vercel.app/) passed the public HTTPS smoke test and opened directly to Shift Close in the browser. See [the hosting notes](vercel-demo.md).
- [ ] Open the official form while signed in. Verify required questions, sections, link accessibility, attachment format and size limits. The page observed from a signed-out session showed only Google sign-in.
- [ ] Submit only after the entrant approves the completed form and confirms the declarations. Save the organizer’s confirmation.

[Official challenge instructions](https://www.geeksforgeeks.org/build-with-codex-access-code) · [Official submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)

## Prepared entry copy

| Item to have ready | Copy or source |
| --- | --- |
| Project name | ShopLedger Shift Close |
| Short description | An end-of-day close for kirana shops that compares recorded cash and UPI receipts, keeps Khata credit separate from collections, and flags cancelled or inconsistent invoices. |
| Problem | A shopkeeper can see sales, credit and GST in separate places yet still struggle to explain why counted receipts differ from the day’s recorded activity. |
| What is original | A trading-date close shows expected and observed receipts, distinguishes credit and repayments, and links exceptions to their invoices. This builds on the credited ShopLedger workshop seed. |
| How to evaluate | Open the live demo. Enter cash `1207.08` and UPI `692.14` to see one match and a ₹0.01 discrepancy. Follow the cancellation to its invoice and review the separate Khata collection. |
| GitHub repository | Insert the public URL after publication approval. |
| Codex Evidence Pack | Insert the public link to `docs/codex-evidence-pack.md`, or use the format the signed-in form requires. |
| Runnable release | Insert the v0.9.0 public release/download link after approval. The local archive is `dist/ShopLedger-0.9.0.zip`. |
| Live demo URL | [ShopLedger Shift Close](https://shopledger-demo-two.vercel.app/) |
| Entrant or workshop details | Use the entrant’s registered information and original invitation. Exact required fields are behind sign-in. |
| Additional screenshots or video | Use the screenshot links in [verification](verification.md). No video has been recorded. The demo command reproduces the full scenario. |
