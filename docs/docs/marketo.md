# Marketo

`MarketoClient` handles OAuth token acquisition, caching, bearer authentication, token refresh, retries, and People API operations.

```ts
await marketo.auth.connect();
await marketo.people.upsert({ email: "ada@example.com", firstName: "Ada" });
```

Bulk exports expose job lifecycle helpers:

```ts
const created = await marketo.bulkExports.create("leads", { fields: ["email"] });
await marketo.bulkExports.start("leads", created.result![0].exportId);
await marketo.bulkExports.wait("leads", created.result![0].exportId);
```
