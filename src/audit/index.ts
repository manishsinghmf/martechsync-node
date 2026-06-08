import type { AuditRecord, AuditTrail } from "../types.js";

export class InMemoryAuditTrail implements AuditTrail {
  readonly records: AuditRecord[] = [];

  async record(entry: AuditRecord): Promise<void> {
    this.records.push(entry);
  }
}
