# ShopLedger on Vercel Hobby

The public demo is available at [shopledger-demo-two.vercel.app](https://shopledger-demo-two.vercel.app). The unsigned-in HTTPS smoke test passed for assets, a mixed-GST invoice, a Khata sale and repayment, cancellation, reset, visitor isolation, and blocked export.

Run `node scripts/package-vercel.js` to prepare an isolated deployment directory. The packager copies the application and generates a demo-only database and configuration. Deploy the printed directory. The build creates a private signing key inside the function bundle.

The same ShopLedger routes calculate checkout, invoices and Shift Close. Vercel stores each visitor's temporary sample state in signed cookies. Reset clears that browser's state. A browser reload preserves its session for up to two hours. A new deployment resets existing sessions, and simultaneous writes from separate tabs can overwrite each other. Use the standalone server and persistent store for real records.

Once the deployment is accessible to judges without signing in, run `node scripts/verify-aws-live.js https://YOUR-DEMO.vercel.app` and open the link in a signed-out browser before submission. A protected staging URL is unsuitable for the form.
