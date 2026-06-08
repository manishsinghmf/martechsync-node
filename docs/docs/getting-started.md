# Getting Started

Install and create a sync engine:

```ts
import { MarketoClient, SalesforceClient, SyncEngine } from "martechsync-node";

const sync = new SyncEngine({
  source: new SalesforceClient({ loginUrl, clientId, clientSecret }),
  target: new MarketoClient({ clientId, clientSecret, identityUrl, restUrl })
});

await sync.start();
```
