# Publish the ShopLedger demo on AWS Free plan

The public demo opens directly to Shift Close with a prepared shift. The judge can create sales, record a Khata payment, cancel an order, and open invoices. Each browser receives a separate sample session. Changes expire after two hours and can be reset from the page.

## 1. Confirm the account plan

Create your account through AWS and check that the Console or AWS Settings shows **Free plan** with credits remaining. AWS says the Free plan ends after six months or when the credits run out. A Paid plan can accrue charges beyond its included credits or allowances. If the signup flow requests a payment verification, review the amount and terms yourself before authorizing it. Keep sign-in and verification details private. [AWS plan rules](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html) · [AWS signup guide](https://docs.aws.amazon.com/accounts/latest/reference/sign-in-new.html)

Use the AWS Region assigned to your project in AWS Settings, or a region available to your account if it is a standalone account. Create the table and the function in that same region. Check that both services and the Function URL option are available within your account plan. [AWS project regions](https://docs.aws.amazon.com/accounts/latest/reference/project-regions.html) · [Supported services](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html)

## 2. Prepare the upload

```sh
npm ci
npm test
npm audit --omit=dev --audit-level=high
npm run package:aws
```

The upload is `dist/ShopLedger-aws-demo.zip`. Windows uses the built-in `tar.exe` and macOS or Linux uses `zip`. The package includes its dependencies and a sanitized fixture. File contents and the entrypoint can be checked after extracting the ZIP. The source release for local use is a separate artifact.

Local results for this candidate include 14 passing tests, zero npm advisory findings, and a successful extracted-entrypoint health check. The packaged preview used the AWS SDK with a local DynamoDB protocol stand-in. Browser checks covered the preloaded shift, the ₹0.01 receipt difference, invoice #1009, a ₹1.01 Khata payment, and reset to the original shift. Actual AWS permissions, billing and the deployed URL are the remaining verification steps. [Packaged local preview](../evidence/screenshots/aws-local-preview.jpg)

## 3. Set up the session table

In DynamoDB, create a table called `shopledger-demo-sessions` with string partition key `id`. Choose **Standard**, **Provisioned**, **5 read units**, and **15 write units**, with automatic scaling off. Use one region, the default encryption key, and enable TTL with attribute name `expiresAt`. The table holds temporary demo sessions. Conditional updates ensure that one of two competing writes wins and the other receives a retry message. [DynamoDB getting started](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GettingStartedDynamoDB.html) · [DynamoDB TTL](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html) · [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/)

## 4. Deploy and test privately

1. In Lambda, use **Create Event Function** with **Node.js 24**, name `shopledger-demo`, and the basic logging execution role. Start with 256 MB memory and a 10-second timeout.
2. On the role, scope DynamoDB access to the specific table ARN. Copy the ARN from the DynamoDB table details and substitute it into this inline policy. The role is the AWS identity the function uses to read and save a session.

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["dynamodb:GetItem", "dynamodb:PutItem"],
       "Resource": "PASTE_THE_DEMO_TABLE_ARN_HERE"
     }]
   }
   ```

3. Upload `ShopLedger-aws-demo.zip`, set the handler to `cloud/index.handler`, and set `SHOPLEDGER_DEMO_TABLE` to `shopledger-demo-sessions` in the function environment variables. The function uses role credentials automatically.
4. Run a private Lambda console test with this event. It checks that the actual ZIP loads and the sample shift can be calculated. Set the event's `domainName` to any placeholder Lambda URL hostname for this direct read test.

   ```json
   {
     "version": "2.0",
     "rawPath": "/api/reports/shift-close",
     "rawQueryString": "",
     "headers": {"host": "demo.lambda-url.ap-south-1.on.aws"},
     "requestContext": {
       "domainName": "demo.lambda-url.ap-south-1.on.aws",
       "http": {"method": "GET", "path": "/api/reports/shift-close"}
     },
     "isBase64Encoded": false
   }
   ```

   Expect status 200, cash ₹1,207.08, UPI ₹692.15, and a cancellation. To check that the function can reach the table, repeat with `"cookies": ["__Host-shopledger-demo=00000000-0000-4000-8000-000000000001"]` at the top level. This read uses a test session ID and should still return 200. Actual writes are verified through the public smoke test after the publish gate.

[Node.js Lambda runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html) · [Uploading a ZIP to Lambda](https://docs.aws.amazon.com/lambda/latest/dg/configuration-function-zip.html)

## 5. Publish and verify the URL

After the Free plan and private checks pass and you approve publication, create a **Function URL** with `NONE` authorization and no external CORS rule. That enables a judge with no AWS login to reach the demo. Review the function policy and confirm only URL invocation is granted publicly. Set reserved concurrency to 2 if the account quota allows it, and use a short CloudWatch log retention such as seven days. Check the account's Free plan usage after traffic begins. [Function URL configuration and throttling](https://docs.aws.amazon.com/lambda/latest/dg/urls-configuration.html) · [Public Function URL permissions](https://docs.aws.amazon.com/lambda/latest/dg/urls-auth.html) · [Lambda pricing](https://aws.amazon.com/lambda/pricing/)

Replace the placeholder address with the new Function URL and run the live checker.

```sh
node scripts/verify-aws-live.js https://your-id.lambda-url.ap-south-1.on.aws
```

Then open the exact URL in a clean browser context with no AWS login. Check the cash/UPI comparison and an invoice, place a sale, record a repayment, cancel the sale, and check a second session for isolation. Capture the URL and screenshots for the Evidence Pack. Use the URL in the submission only after both checks pass and the entrant approves the final form. Leave the endpoint available through judging by monitoring the plan's remaining credits and expiry date. When the judging window is over, clean up the Function URL, function, log group and demo table.
