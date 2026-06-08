# Sync Engine

The sync engine coordinates source reads, mapping, destination upserts, and audit records.

```ts
const sync = new SyncEngine({
  source: salesforce,
  target: marketo,
  mapping: {
    FirstName: "firstName",
    LastName: "lastName",
    Email: "email"
  },
  mode: "oneWay"
});

await sync.run();
```
