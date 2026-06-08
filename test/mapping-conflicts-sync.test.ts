import { describe, expect, it } from "vitest";
import { ConflictResolver, InMemoryAuditTrail, MappingEngine, SyncEngine, type Connector } from "../src/index.js";

describe("MappingEngine", () => {
  it("maps configured fields and omits missing fields", () => {
    const mapping = new MappingEngine({ FirstName: "firstName", LastName: "lastName", Email: "email" });

    expect(mapping.map({ FirstName: "Ada", Email: "ada@example.com", Ignored: "x" })).toEqual({
      firstName: "Ada",
      email: "ada@example.com"
    });
  });
});

describe("ConflictResolver", () => {
  it("supports latestWins", async () => {
    const resolver = new ConflictResolver({ policy: "latestWins" });
    const resolved = await resolver.resolve({
      sourceSystem: "salesforce",
      targetSystem: "marketo",
      source: { updatedAt: "2026-06-04T12:00:00Z", data: { email: "new@example.com" } },
      target: { updatedAt: "2026-06-04T11:00:00Z", data: { email: "old@example.com" } }
    });

    expect(resolved.data.email).toBe("new@example.com");
  });
});

describe("SyncEngine", () => {
  it("runs one-way sync with mapping and audit", async () => {
    const source: Connector = {
      system: "salesforce",
      fetchChanges: async () => [{ externalId: "1", data: { FirstName: "Ada", Email: "ada@example.com" } }]
    };
    const target: Connector = {
      system: "marketo",
      upsert: async (_entityType, records) => records.map((record) => ({ externalId: record.externalId ?? "", status: "success" }))
    };
    const audit = new InMemoryAuditTrail();

    const sync = new SyncEngine({
      source,
      target,
      audit,
      mapping: { FirstName: "firstName", Email: "email" }
    });

    await expect(sync.run()).resolves.toEqual([{ externalId: "1", status: "success" }]);
    expect(audit.records).toHaveLength(1);
    expect(audit.records[0]).toMatchObject({ sourceSystem: "salesforce", destinationSystem: "marketo", status: "success" });
  });
});
