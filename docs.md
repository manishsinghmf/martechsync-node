# MartechSync Node User Manual

## What This Project Can Do

`martechsync-node` is a TypeScript SDK and integration framework for moving marketing and CRM data between systems such as Marketo, Salesforce, HubSpot, custom apps, queues, webhooks, and databases.

Today, this repository provides:

- A Node 22+ TypeScript ESM SDK package named `martechsync-node`.
- A production-ready core for HTTP requests, typed errors, retries, and Marketo OAuth token handling.
- A Marketo connector with automatic OAuth token caching, bearer authentication, token refresh after auth failures, retries, and People API helpers.
- Framework-level connector surfaces for Salesforce and HubSpot.
- A mapping engine for converting fields between systems.
- A sync engine for one-way, reverse, and bidirectional sync orchestration.
- Conflict resolution policies.
- Queue, webhook, audit trail, monitoring, and CLI scaffolding.
- Unit tests, TypeScript type checking, TypeDoc generation, and Docusaurus-ready docs files.

The most complete module right now is the Marketo auth and People API flow. Other modules are typed framework scaffolds that are ready to be expanded into full vendor implementations.

## Quick Start: Use the SDK Step by Step

Follow these steps when using this SDK in this repository.

### Step 1: Install dependencies

```bash
npm install
```

### Step 2: Check that the project is healthy

```bash
npm run typecheck
npm test
```

If both commands pass, the SDK source code and tests are working locally.

### Step 3: Build the SDK

```bash
npm run build
```

This creates the compiled SDK in:

```text
dist/
```

Use `dist/index.js` when running local JavaScript examples directly from this repository.

### Step 4: Create a local test script

Create a file named `example-local-sync.js` in the project root:

```js
import {
  InMemoryAuditTrail,
  MappingEngine,
  SyncEngine
} from "./dist/index.js";

const source = {
  system: "salesforce",
  async fetchChanges() {
    return [
      {
        externalId: "contact-1",
        data: {
          FirstName: "Ada",
          LastName: "Lovelace",
          Email: "ada@example.com"
        }
      }
    ];
  }
};

const target = {
  system: "marketo",
  async upsert(entityType, records) {
    console.log("Entity type:", entityType);
    console.log("Records sent to target:", records);

    return records.map((record) => ({
      externalId: record.externalId,
      status: "success"
    }));
  }
};

const mapping = new MappingEngine({
  FirstName: "firstName",
  LastName: "lastName",
  Email: "email"
});

const audit = new InMemoryAuditTrail();

const sync = new SyncEngine({
  source,
  target,
  mapping,
  audit,
  mode: "oneWay",
  entityType: "people"
});

const results = await sync.run();

console.log("Sync results:", results);
console.log("Audit records:", audit.records);
```

Run it:

```bash
node example-local-sync.js
```

Expected result:

- The Salesforce-style fields are mapped into Marketo-style fields.
- The target receives a `people` upsert.
- The sync result returns `success`.
- An audit record is stored in memory.

This is the easiest way to understand the SDK without real Salesforce or Marketo credentials.

### Step 5: Use real Marketo credentials

Set these environment variables:

```bash
export MARKETO_CLIENT_ID="your-client-id"
export MARKETO_CLIENT_SECRET="your-client-secret"
export MARKETO_IDENTITY_URL="https://123-ABC-456.mktorest.com"
export MARKETO_REST_URL="https://123-ABC-456.mktorest.com"
```

Create `example-marketo.js`:

```js
import { MarketoClient } from "./dist/index.js";

const marketo = new MarketoClient({
  clientId: process.env.MARKETO_CLIENT_ID,
  clientSecret: process.env.MARKETO_CLIENT_SECRET,
  identityUrl: process.env.MARKETO_IDENTITY_URL,
  restUrl: process.env.MARKETO_REST_URL,
  retry: {
    attempts: 5,
    backoff: "exponential"
  }
});

await marketo.auth.connect();

const result = await marketo.people.upsert({
  email: "test@example.com",
  firstName: "Test",
  lastName: "User"
});

console.log(result);
```

Run it:

```bash
node example-marketo.js
```

The SDK handles Marketo OAuth token creation, token caching, bearer auth headers, retry behavior, and token refresh after auth failures.

### Step 6: Use it from another project

After this SDK is published to npm, install it normally:

```bash
npm install martechsync-node
```

Then import from the package name:

```ts
import { MarketoClient, SyncEngine } from "martechsync-node";
```

Before publishing, use it locally from this repository by importing from `./dist/index.js` after running:

```bash
npm run build
```

## Requirements

- Node.js `22` or newer.
- npm.

Check your versions:

```bash
node --version
npm --version
```

## Install Dependencies

From the project root:

```bash
npm install
```

## Run Tests

Run the unit test suite:

```bash
npm test
```

Current tests cover:

- Marketo token acquisition.
- Token cache reuse.
- Token refresh after auth failure.
- Marketo People API request shape.
- Retry behavior for retryable and non-retryable failures.
- Field mapping.
- Conflict resolution.
- One-way sync orchestration and audit records.

## Type Check

Validate TypeScript without emitting build files:

```bash
npm run typecheck
```

## Build the SDK

Build ESM JavaScript and TypeScript declaration files into `dist/`:

```bash
npm run build
```

After building, the package entrypoint is:

```text
dist/index.js
```

## Generate API Docs

Generate TypeDoc API documentation:

```bash
npm run docs
```

The generated API site is written to:

```text
docs/api/
```

You may see warnings about internal Marketo helper classes not being separately included in the docs. The docs still generate successfully.

## CLI

Build first:

```bash
npm run build
```

Then run:

```bash
node dist/cli/index.js help
node dist/cli/index.js version
```

The CLI is currently a scaffold with `help` and `version` commands.

## Using the SDK in Code

### Marketo Client

```ts
import { MarketoClient } from "martechsync-node";

const marketo = new MarketoClient({
  clientId: process.env.MARKETO_CLIENT_ID!,
  clientSecret: process.env.MARKETO_CLIENT_SECRET!,
  identityUrl: process.env.MARKETO_IDENTITY_URL!,
  restUrl: process.env.MARKETO_REST_URL!,
  retry: {
    attempts: 5,
    backoff: "exponential"
  }
});

await marketo.auth.connect();

await marketo.people.upsert({
  email: "ada@example.com",
  firstName: "Ada",
  lastName: "Lovelace"
});
```

Marketo tokens are cached automatically. API requests use:

```text
Authorization: Bearer <token>
```

The SDK does not send Marketo tokens as query parameters.

### Marketo People API

Available helpers:

```ts
await marketo.people.create({ email: "new@example.com" });
await marketo.people.update({ id: 123, firstName: "Ada" });
await marketo.people.upsert({ email: "ada@example.com" });
await marketo.people.delete(123);
await marketo.people.findByEmail("ada@example.com");
await marketo.people.findById(123);
```

### Field Mapping

Use `MappingEngine` to convert source fields into target fields:

```ts
import { MappingEngine } from "martechsync-node";

const mapping = new MappingEngine({
  FirstName: "firstName",
  LastName: "lastName",
  Email: "email"
});

const mapped = mapping.map({
  FirstName: "Ada",
  LastName: "Lovelace",
  Email: "ada@example.com"
});
```

Output:

```ts
{
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com"
}
```

### Sync Engine

The sync engine connects a source connector to a target connector.

```ts
import { MarketoClient, SalesforceClient, SyncEngine } from "martechsync-node";

const salesforce = new SalesforceClient({
  loginUrl: process.env.SALESFORCE_LOGIN_URL!,
  clientId: process.env.SALESFORCE_CLIENT_ID!,
  clientSecret: process.env.SALESFORCE_CLIENT_SECRET!
});

const marketo = new MarketoClient({
  clientId: process.env.MARKETO_CLIENT_ID!,
  clientSecret: process.env.MARKETO_CLIENT_SECRET!,
  identityUrl: process.env.MARKETO_IDENTITY_URL!,
  restUrl: process.env.MARKETO_REST_URL!
});

const sync = new SyncEngine({
  source: salesforce,
  target: marketo,
  mode: "oneWay",
  mapping: {
    FirstName: "firstName",
    LastName: "lastName",
    Email: "email"
  }
});

await sync.run();
```

Supported modes:

- `oneWay`
- `reverse`
- `bidirectional`

Important: for real sync work, a source connector must implement `fetchChanges()` and the target connector must implement `upsert()`.

### Conflict Resolution

```ts
import { ConflictResolver } from "martechsync-node";

const resolver = new ConflictResolver({
  policy: "latestWins"
});
```

Supported policies:

- `latestWins`
- `salesforceMaster`
- `marketoMaster`
- `customResolver`

### Audit Trail

```ts
import { InMemoryAuditTrail, SyncEngine } from "martechsync-node";

const audit = new InMemoryAuditTrail();

const sync = new SyncEngine({
  source,
  target,
  audit
});

await sync.run();

console.log(audit.records);
```

Audit records include:

```ts
{
  sourceSystem: "salesforce",
  destinationSystem: "marketo",
  entityType: "people",
  operation: "upsert",
  status: "success",
  syncedAt: "2026-06-04T12:00:00Z"
}
```

### Webhooks and Queues

The base package includes an in-memory queue adapter:

```ts
import { QueueProcessor, createWebhookHandler } from "martechsync-node";

const queue = new QueueProcessor({ provider: "memory" });

const handler = createWebhookHandler({
  provider: "salesforce",
  queue,
  validate: (payload): payload is Record<string, unknown> => typeof payload === "object" && payload !== null
});

const result = await handler({ id: "event-1", type: "contact.updated" });

console.log(result.jobId);
```

BullMQ, SQS, and RabbitMQ are exposed as adapter targets, but their concrete adapters are not implemented yet. For those providers, install the provider package and pass your own `QueueAdapter`.

## Local Testing Without Real Marketo Credentials

The test suite uses mocked `fetch`, so you can verify behavior without external accounts:

```bash
npm test
```

To experiment manually, create a small local script after building:

```bash
npm run build
```

Example:

```js
import { MappingEngine } from "./dist/index.js";

const mapping = new MappingEngine({
  FirstName: "firstName",
  Email: "email"
});

console.log(mapping.map({
  FirstName: "Ada",
  Email: "ada@example.com"
}));
```

Run it with:

```bash
node your-script.js
```

## Project Scripts

```bash
npm install
npm run typecheck
npm test
npm run build
npm run docs
```

## Current Limitations

- Marketo auth and People API are the most complete production-ready parts.
- Salesforce and HubSpot clients expose basic typed upsert surfaces, but full OAuth/session handling is not complete yet.
- Database connectors are not implemented yet.
- BullMQ, SQS, and RabbitMQ require custom adapters at this stage.
- The CLI is currently a minimal scaffold.
- Bulk export helpers exist, but should be tested against real Marketo sandbox behavior before production use.

## Recommended Next Steps

1. Add full Salesforce OAuth and instance URL handling.
2. Add integration tests against Marketo sandbox credentials.
3. Implement BullMQ, SQS, and RabbitMQ adapters.
4. Add persistent audit storage.
5. Expand CLI commands for running configured sync jobs.
