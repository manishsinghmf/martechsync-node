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