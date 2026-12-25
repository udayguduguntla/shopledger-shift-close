# Working on ShopLedger

- This is a CommonJS Node 24 and Express 4 app with a vanilla browser UI. `server.js` wires `routes/` to domain functions in `lib/`. The seed is `data/db.json`.
- Run `npm ci` and `npm start` from the repository root for a local working database. Run `npm run demo` for an isolated shift populated through the normal API. See the README for settings and test commands.
- Keep pricing, invoice numbers, stock and Khata mutations consistent. Amounts are INR rounded to two decimals. Preserve historic records and sample data.
- Write targeted `node:test` regressions for correctness fixes. HTTP tests must use a scratch database and a loopback ephemeral port.
- The workshop deliverable is one focused invoice ticket. The contest extension is tracked in `docs/execution-plan.md`. Update `docs/progress.md` and add verifiable evidence as work lands.
- Keep real customer data and credentials out of commits and release archives. Obtain the entrant’s approval before publishing or submitting.
