# Queues, Webhooks, and Audit

Queue providers share a common `QueueAdapter` contract. The base package includes an in-memory adapter, while BullMQ, SQS, and RabbitMQ are optional infrastructure adapters.

```ts
const queue = new QueueProcessor({ provider: "memory" });
const handler = createWebhookHandler({ provider: "salesforce", queue });
await handler({ id: "event-1" });
```

Every sync operation can be stored through an `AuditTrail` implementation.
