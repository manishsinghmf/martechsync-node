# MartechSync Node

`martechsync-node` is a TypeScript SDK and integration framework for syncing data between Marketo, Salesforce, HubSpot, custom applications, databases, and event-driven systems.

```ts
import { MarketoClient, SalesforceClient, SyncEngine } from "martechsync-node";

const marketo = new MarketoClient({
  clientId: process.env.MARKETO_CLIENT_ID!,
  clientSecret: process.env.MARKETO_CLIENT_SECRET!,
  identityUrl: process.env.MARKETO_IDENTITY_URL!,
  restUrl: process.env.MARKETO_REST_URL!
});

const salesforce = new SalesforceClient({
  loginUrl: process.env.SALESFORCE_LOGIN_URL!,
  clientId: process.env.SALESFORCE_CLIENT_ID!,
  clientSecret: process.env.SALESFORCE_CLIENT_SECRET!
});

const sync = new SyncEngine({
  source: salesforce,
  target: marketo,
  mode: "oneWay"
});

await sync.start();
```

## Scripts

- `npm run build` builds ESM output and declarations.
- `npm test` runs unit tests.
- `npm run typecheck` validates TypeScript.
- `npm run docs` generates TypeDoc output.
