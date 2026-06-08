import { HttpClient } from "../../core/http.js";
import type { Connector, ConnectorRecord, RetryConfig, SyncOperationResult } from "../../types.js";

export interface HubSpotClientOptions {
  accessToken: string;
  baseUrl?: string;
  retry?: RetryConfig;
  fetch?: typeof fetch;
}

export class HubSpotClient implements Connector {
  readonly system = "hubspot";
  private readonly http: HttpClient;

  constructor(options: HubSpotClientOptions) {
    this.http = new HttpClient({
      baseUrl: options.baseUrl ?? "https://api.hubapi.com",
      getAuthHeader: async () => `Bearer ${options.accessToken}`,
      ...(options.retry ? { retry: options.retry } : {}),
      ...(options.fetch ? { fetch: options.fetch } : {})
    });
  }

  async upsertObject(objectType: string, idProperty: string, records: Record<string, unknown>[]): Promise<unknown> {
    return this.http.request({
      method: "POST",
      path: `/crm/v3/objects/${objectType}/batch/upsert`,
      body: { idProperty, inputs: records.map((properties) => ({ properties })) }
    });
  }

  async upsert(entityType: string, records: ConnectorRecord[]): Promise<SyncOperationResult[]> {
    await this.upsertObject(entityType, "externalId", records.map((record) => record.data));
    return records.map((record) => compactResult({ externalId: record.externalId, id: record.id, status: "success" }));
  }
}

function compactResult(result: Partial<SyncOperationResult> & Pick<SyncOperationResult, "status">): SyncOperationResult {
  return Object.fromEntries(Object.entries(result).filter(([, value]) => value !== undefined)) as unknown as SyncOperationResult;
}
