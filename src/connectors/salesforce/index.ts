import { HttpClient } from "../../core/http.js";
import type { Connector, ConnectorRecord, RetryConfig, SyncOperationResult } from "../../types.js";

export interface SalesforceClientOptions {
  loginUrl: string;
  clientId: string;
  clientSecret: string;
  instanceUrl?: string;
  retry?: RetryConfig;
  fetch?: typeof fetch;
}

export class SalesforceClient implements Connector {
  readonly system = "salesforce";
  readonly contacts: SalesforceObjectApi;
  readonly leads: SalesforceObjectApi;
  readonly accounts: SalesforceObjectApi;
  readonly opportunities: SalesforceObjectApi;
  private readonly http: HttpClient;

  constructor(options: SalesforceClientOptions) {
    this.http = new HttpClient({
      baseUrl: options.instanceUrl ?? options.loginUrl,
      ...(options.retry ? { retry: options.retry } : {}),
      ...(options.fetch ? { fetch: options.fetch } : {})
    });
    this.contacts = new SalesforceObjectApi(this.http, "Contact");
    this.leads = new SalesforceObjectApi(this.http, "Lead");
    this.accounts = new SalesforceObjectApi(this.http, "Account");
    this.opportunities = new SalesforceObjectApi(this.http, "Opportunity");
  }

  async upsert(entityType: string, records: ConnectorRecord[]): Promise<SyncOperationResult[]> {
    const api = new SalesforceObjectApi(this.http, entityType);
    await Promise.all(records.map((record) => api.upsert(record.externalId ?? record.id ?? "Id", record.data)));
    return records.map((record) => compactResult({ externalId: record.externalId, id: record.id, status: "success" }));
  }
}

function compactResult(result: Partial<SyncOperationResult> & Pick<SyncOperationResult, "status">): SyncOperationResult {
  return Object.fromEntries(Object.entries(result).filter(([, value]) => value !== undefined)) as unknown as SyncOperationResult;
}

export class SalesforceObjectApi {
  constructor(private readonly http: HttpClient, private readonly objectName: string) {}

  async upsert(externalIdField: string, record: Record<string, unknown>): Promise<unknown> {
    const externalId = record[externalIdField];
    return this.http.request({
      method: "PATCH",
      path: `/services/data/v60.0/sobjects/${this.objectName}/${externalIdField}/${externalId}`,
      body: record
    });
  }
}
