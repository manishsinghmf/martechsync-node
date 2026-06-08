import type { AuditTrail, Connector, ConnectorRecord, FieldMapping, SyncMode, SyncOperationResult } from "../types.js";
import { MappingEngine } from "../mapping/index.js";

export interface SyncEngineOptions {
  source: Connector;
  target: Connector;
  mode?: SyncMode;
  mapping?: FieldMapping | MappingEngine;
  entityType?: string;
  audit?: AuditTrail;
}

export class SyncEngine {
  private readonly mode: SyncMode;
  private readonly mapping: MappingEngine | undefined;
  private readonly entityType: string;

  constructor(private readonly options: SyncEngineOptions) {
    this.mode = options.mode ?? "oneWay";
    this.mapping = options.mapping instanceof MappingEngine ? options.mapping : options.mapping ? new MappingEngine(options.mapping) : undefined;
    this.entityType = options.entityType ?? "people";
  }

  /**
   * Business Purpose:
   * Runs a one-shot sync between configured source and target systems.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await sync.run()
   */
  async run(cursor?: string): Promise<SyncOperationResult[]> {
    if (this.mode === "reverse") {
      return this.syncDirection(this.options.target, this.options.source, cursor);
    }

    if (this.mode === "bidirectional") {
      const forward = await this.syncDirection(this.options.source, this.options.target, cursor);
      const reverse = await this.syncDirection(this.options.target, this.options.source, cursor);
      return [...forward, ...reverse];
    }

    return this.syncDirection(this.options.source, this.options.target, cursor);
  }

  /**
   * Business Purpose:
   * Starts sync processing for queued or repeated integration workflows.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await sync.start()
   */
  async start(cursor?: string): Promise<SyncOperationResult[]> {
    return this.run(cursor);
  }

  private async syncDirection(source: Connector, target: Connector, cursor?: string): Promise<SyncOperationResult[]> {
    if (!source.fetchChanges) {
      return [];
    }

    const records = await source.fetchChanges(cursor);
    const mapped = this.mapping ? records.map((record) => ({ ...record, data: this.mapping!.map(record.data) })) : records;
    const results = target.upsert ? await target.upsert(this.entityType, mapped) : skipped(mapped, `Target ${target.system} does not support upsert.`);

    await Promise.all(results.map((result) => {
      const entry = {
        sourceSystem: source.system,
        destinationSystem: target.system,
        entityType: this.entityType,
        operation: "upsert",
        status: result.status,
        syncedAt: new Date().toISOString(),
        externalIds: [result.externalId].filter((value): value is string => Boolean(value)),
        ...(result.error ? { error: { message: result.error } } : {})
      };
      return this.options.audit?.record(entry);
    }));

    return results;
  }
}

function skipped(records: ConnectorRecord[], error: string): SyncOperationResult[] {
  return records.map((record) => Object.fromEntries(Object.entries({ id: record.id, externalId: record.externalId, status: "skipped", error }).filter(([, value]) => value !== undefined)) as unknown as SyncOperationResult);
}
