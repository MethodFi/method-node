# method-node

Official Node.js / TypeScript library for the [Method API](https://docs.methodfi.com).

[![NPM](https://img.shields.io/npm/v/method-node.svg)](https://www.npmjs.com/package/method-node)

- **API Documentation:** [https://docs.methodfi.com](https://docs.methodfi.com)
- **Default API Version:** `2026-03-30` (configurable via `methodVersion`)
- **Module Support:** Native ESM (`import`) and CommonJS (`require`) with bundled TypeScript declarations

---

## Installation

```bash
npm install method-node
```

---

## Quickstart

### ESM

```ts
import { Method, Environments } from 'method-node';

const method = new Method({
  apiKey: process.env.METHOD_API_KEY!,
  env: Environments.dev,
});
```

### CommonJS

```js
const { Method, Environments } = require('method-node');

const method = new Method({
  apiKey: process.env.METHOD_API_KEY,
  env: Environments.dev,
});
```

> Always build and test against `Environments.dev` or `Environments.sandbox` before switching to `Environments.production`.

### Configuration Options

```ts
const method = new Method({
  apiKey: process.env.METHOD_API_KEY!,
  env: Environments.dev,
  methodVersion: '2026-03-30', // Optional: defaults to '2026-03-30'
  baseURL: undefined,          // Optional: custom API base URL
  httpsAgent: undefined,       // Optional: custom Node https.Agent
  axiosRetryConfig: undefined, // Optional: axios-retry configuration
  onRequest: (event) => {},    // Optional: request lifecycle hook
  onResponse: (event) => {},   // Optional: response lifecycle hook
});
```

---

## Entities & Connect

```ts
// Create an individual entity
const entity = await method.entities.create(
  {
    type: 'individual',
    individual: {
      first_name: 'Kevin',
      last_name: 'Doyle',
      phone: '+16505555555',
      email: 'kevin.doyle@gmail.com',
      dob: '1997-03-18',
    },
    address: {
      line1: '3300 N Interstate 35',
      line2: null,
      city: 'Austin',
      state: 'TX',
      zip: '78705',
    },
  },
  { idempotency_key: 'ent-create-001' },
);

// Trigger Connect for an entity
const connect = await method.entities(entity.id).connect.create();

// Trigger Entity Attributes (2026-03-30)
const attributes = await method.entities(entity.id).attributes.create();
```

---

## Opal

Create short-lived tokens for embeddable Opal sessions, inspect or release balance-transfer sessions from your backend, and list session events:

```ts
import { OpalModes } from 'method-node';

// Create an Opal token (Connect)
const token = await method.opal.token.create({
  entity_id: 'ent_au22b1fbFJbp8',
  mode: OpalModes.connect,
  connect: {
    selection_type: 'multiple',
    account_filters: {
      include: {
        account_types: ['credit_card', 'auto_loan', 'student_loans'],
      },
    },
  },
});

// Create an Opal token (Balance Transfer)
const btToken = await method.opal.token.create({
  entity_id: 'ent_au22b1fbFJbp8',
  mode: OpalModes.balance_transfer,
  balance_transfer: {
    loan_amount: 1000000,
    minimum_payment: 10000,
    maximum_payment: 1000000,
  },
});

// Inspect or deactivate an Opal token (authenticated with the Opal token)
const sessionFromToken = await method.opal.token.retrieve(token.token);
await method.opal.token.deactivate(token.token);

// List Opal session events (authenticated with the Opal token)
const opalEvents = await method.opal.events.list(token.token);

// Retrieve a session or release Balance Transfer payments (authenticated with your secret API key)
const session = await method.opal.sessions.retrieve(btToken.session_id);
const released = await method.opal.sessions.releasePayments(btToken.session_id, {
  source: 'acc_JMJZTrpu3vAmA',
});
```

---

## Accounts, Preauth & Payment Instruments

```ts
// Retrieve an account
const account = await method.accounts.retrieve('acc_b9q2XVAnNFbp3');

// Create and retrieve a PreauthSignals assessment
const preauth = await method.accounts('acc_4m9amk4KFiaQX').preauth.create({
  purchase: {
    amount: 9999,
    mcc: '4511',
  },
});
const assessment = await method.accounts('acc_4m9amk4KFiaQX').preauth.retrieve(preauth.id);

// Update an inbound ACH/wire payment instrument's reversal account
const updatedInstrument = await method
  .accounts('acc_GAzrD99cUqGEN')
  .paymentInstruments
  .update('pmt_inst_cLbaArHhfDBDf', {
    inbound_achwire_payment: {
      reversal_account: 'acc_BcRdHNjb9TYKY',
    },
  });
```

---

## Payments

Pass `idempotency_key` in the second argument to send it as the `Idempotency-Key` HTTP header:

```ts
const payment = await method.payments.create(
  {
    amount: 5000,
    source: 'acc_JMJZTrpu3vAmA',
    destination: 'acc_AXthEBs9NPbfa',
    description: 'Loan Pmt',
    reversal_account: 'acc_3YPBwaEmTAf4K',
  },
  { idempotency_key: 'pmt-unique-key-123' },
);
```

---

## Webhooks & Signature Verification

### Manage Webhooks

```ts
const webhook = await method.webhooks.create({
  type: 'payment.update',
  url: 'https://api.example.app/webhook',
  auth_token: process.env.METHOD_WEBHOOK_AUTH_TOKEN,
  hmac_secret: process.env.METHOD_WEBHOOK_HMAC_SECRET,
});

const webhooks = await method.webhooks.list();
```

### Verify Incoming Webhook Requests

`method.webhooks.constructEvent` verifies the `Authorization` header (when `auth_token` is provided), the `method-webhook-signature` HMAC-SHA256 digest (when `hmac_secret` is provided) using constant-time comparison that never throws on length mismatches, and that `method-webhook-timestamp` is within 5 minutes (`tolerance_seconds`, set to `0` to disable). It runs completely offline with no API call.

Pass the **raw request body** (`string` or `Buffer`), because the signature is computed over the exact bytes Method sent.

```ts
import express from 'express';
import { Method, Environments, MethodWebhookVerificationError } from 'method-node';

const method = new Method({
  apiKey: process.env.METHOD_API_KEY!,
  env: Environments.dev,
});
const app = express();

app.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  try {
    event = method.webhooks.constructEvent({
      payload: req.body, // Raw Buffer or string
      headers: req.headers,
      hmac_secret: process.env.METHOD_WEBHOOK_HMAC_SECRET,
      auth_token: process.env.METHOD_WEBHOOK_AUTH_TOKEN,
      // Optional: set to 'none' if the webhook uses auth_token_delivery_encoding: 'none'
      auth_token_delivery_encoding: 'base64',
    });
  } catch (error) {
    if (error instanceof MethodWebhookVerificationError) {
      return res.status(401).send(error.code);
    }
    throw error;
  }

  res.sendStatus(200);
  // event.payload     -> { webhook_id, id, type, op, path, event, refs }
  // event.delivery_id -> method-webhook-delivery-id (stable across retries for deduplication)
  // event.timestamp   -> UNIX timestamp in seconds
});
```

`headers` accepts Node's `req.headers`, a plain object, or a Fetch API `Headers` instance (Next.js, Hono, Cloudflare Workers). `constructWebhookEvent` and `computeWebhookSignature` are also exported directly from `method-node` for use without instantiating a `Method` client.

---

## Reports, Report Schedules, Files & Intents

```ts
// List, create, retrieve, and download Reports
const reports = await method.reports.list({
  from_date: '2026-03-01',
  to_date: '2026-03-31',
});
const report = await method.reports.create({ type: 'payments.created.current' });
const csv = await method.reports.download(report.id);

// Manage Report Schedules
const schedule = await method.reportSchedules.create({
  type: 'payments.created.previous_day',
  email_recipients: ['reports@example.com'],
});
await method.reportSchedules.update(schedule.id, {
  email_recipients: ['ops@example.com', 'reports@example.com'],
});
const schedules = await method.reportSchedules.list();
await method.reportSchedules.delete(schedule.id);

// Retrieve and download Files (returns raw Buffer; call .toString('utf8') for JSON/XML)
const file = await method.files.retrieve('file_jZWkPMhXPeYAn');
const fileBuffer = await method.files.download('file_jZWkPMhXPeYAn');

// Create an Intent
const intent = await method.intents.create({
  event: 'lending.application_started',
  identity: { entity_id: 'ent_au22b1fbFJbp8' },
  context: {
    external_user_id: 'usr_8842',
    source: 'app',
  },
});
```

---

## Simulations (Development Environment Only)

```ts
// Update a payment's status in dev
const payment = await method.simulate.payments.update('pmt_rPrDPEwyCVUcm', {
  status: 'processing',
});

// Simulate a transaction for an account
const transaction = await method.simulate.accounts('acc_r6JUYN67HhCEM').transactions.create();
```

---

## Documentation & Support

- Full API reference, guides, and webhook catalogs: [https://docs.methodfi.com](https://docs.methodfi.com)
- Issues and bug reports: [https://github.com/MethodFi/method-node/issues](https://github.com/MethodFi/method-node/issues)
