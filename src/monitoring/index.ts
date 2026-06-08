import type { AuditRecord } from "../types.js";

export interface SyncMonitor {
  onAudit?(record: AuditRecord): void | Promise<void>;
  onError?(error: unknown): void | Promise<void>;
}

export class NoopSyncMonitor implements SyncMonitor {}
