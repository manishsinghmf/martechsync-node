import { HttpClient } from "../../core/http.js";
import type { Connector, ConnectorRecord, SyncOperationResult } from "../../types.js";
import { MarketoAuthClient } from "./auth.js";
import { MarketoPeopleApi } from "./people.js";
import type { BulkExportJob, MarketoClientOptions, MarketoResponse } from "./types.js";

export class MarketoClient implements Connector {
  readonly system = "marketo";
  readonly auth: MarketoAuthClient;
  readonly people: MarketoPeopleApi;
  readonly companies: MarketoCompaniesApi;
  readonly activities: MarketoActivitiesApi;
  readonly customObjects: MarketoCustomObjectsApi;
  readonly bulkExports: MarketoBulkExportsApi;
  readonly bulkImports: MarketoBulkImportsApi;

  constructor(options: MarketoClientOptions) {
    this.auth = new MarketoAuthClient(options);
    const httpOptions = {
      baseUrl: options.restUrl,
      getAuthHeader: () => this.auth.authorizationHeader(),
      refreshAuth: () => this.auth.refresh()
    };
    const http = new HttpClient({
      ...httpOptions,
      ...(options.retry ? { retry: options.retry } : {}),
      ...(options.logger ? { logger: options.logger } : {}),
      ...(options.fetch ? { fetch: options.fetch } : {})
    });

    this.people = new MarketoPeopleApi(http);
    this.companies = new MarketoCompaniesApi(http);
    this.activities = new MarketoActivitiesApi(http);
    this.customObjects = new MarketoCustomObjectsApi(http);
    this.bulkExports = new MarketoBulkExportsApi(http);
    this.bulkImports = new MarketoBulkImportsApi(http);
  }

  async upsert(entityType: string, records: ConnectorRecord[]): Promise<SyncOperationResult[]> {
    if (entityType !== "people" && entityType !== "leads") {
      return records.map((record) => compactResult({ externalId: record.externalId, status: "skipped", error: `Unsupported Marketo entity ${entityType}` }));
    }

    const response = await this.people.upsert(records.map((record) => record.data));
    return records.map((record, index) => compactResult({
      externalId: record.externalId,
      id: String(response.result?.[index] && typeof response.result[index] === "object" ? (response.result[index] as { id?: unknown }).id ?? "" : ""),
      status: response.success ? "success" : "failed",
      error: response.errors?.[0]?.message
    }));
  }
}

function compactResult(result: Partial<SyncOperationResult> & Pick<SyncOperationResult, "status">): SyncOperationResult {
  return Object.fromEntries(Object.entries(result).filter(([, value]) => value !== undefined && value !== "")) as unknown as SyncOperationResult;
}

class MarketoCompaniesApi {
  constructor(private readonly http: HttpClient) {}

  async create(company: Record<string, unknown>): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: "/rest/v1/companies.json", body: { action: "createOnly", input: [company] } });
  }

  async update(company: Record<string, unknown>): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: "/rest/v1/companies.json", body: { action: "updateOnly", input: [company] } });
  }

  async upsert(company: Record<string, unknown> | Record<string, unknown>[], lookupField = "externalCompanyId"): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: "/rest/v1/companies.json", body: { action: "createOrUpdate", lookupField, input: Array.isArray(company) ? company : [company] } });
  }
}

class MarketoActivitiesApi {
  constructor(private readonly http: HttpClient) {}

  async get(nextPageToken: string, activityTypeIds: number[], sinceDatetime?: string): Promise<MarketoResponse> {
    return this.http.request({ path: "/rest/v1/activities.json", query: { nextPageToken, activityTypeIds: activityTypeIds.join(","), sinceDatetime } });
  }

  async search(filterType: string, filterValues: string[], activityTypeIds?: number[]): Promise<MarketoResponse> {
    return this.http.request({ path: "/rest/v1/activities.json", query: { filterType, filterValues: filterValues.join(","), activityTypeIds: activityTypeIds?.join(",") } });
  }
}

class MarketoCustomObjectsApi {
  constructor(private readonly http: HttpClient) {}

  async upsert(name: string, records: Record<string, unknown>[], dedupeBy = "dedupeFields"): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: `/rest/v1/customobjects/${name}.json`, body: { action: "createOrUpdate", dedupeBy, input: records } });
  }

  async find(name: string, filterType: string, filterValues: string[]): Promise<MarketoResponse> {
    return this.http.request({ path: `/rest/v1/customobjects/${name}.json`, query: { filterType, filterValues: filterValues.join(",") } });
  }

  async delete(name: string, records: Record<string, unknown>[], dedupeBy = "dedupeFields"): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: `/rest/v1/customobjects/${name}/delete.json`, body: { dedupeBy, input: records } });
  }
}

class MarketoBulkExportsApi {
  constructor(private readonly http: HttpClient) {}

  async create(type: "leads" | "activities", payload: Record<string, unknown>): Promise<MarketoResponse<BulkExportJob>> {
    return this.http.request({ method: "POST", path: `/bulk/v1/${type}/export/create.json`, body: payload });
  }

  async start(type: "leads" | "activities", exportId: string): Promise<MarketoResponse<BulkExportJob>> {
    return this.http.request({ method: "POST", path: `/bulk/v1/${type}/export/${exportId}/enqueue.json` });
  }

  async wait(type: "leads" | "activities", exportId: string, options: { intervalMs?: number; timeoutMs?: number } = {}): Promise<BulkExportJob> {
    const startedAt = Date.now();
    const intervalMs = options.intervalMs ?? 2_000;
    const timeoutMs = options.timeoutMs ?? 120_000;

    while (Date.now() - startedAt < timeoutMs) {
      const status = await this.http.request<MarketoResponse<BulkExportJob>>({ path: `/bulk/v1/${type}/export/${exportId}/status.json` });
      const job = status.result?.[0];
      if (job?.status === "Completed" || job?.status === "Failed" || job?.status === "Cancelled") {
        return job;
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error(`Timed out waiting for Marketo bulk export ${exportId}.`);
  }

  async download(type: "leads" | "activities", exportId: string): Promise<string> {
    return this.http.request<string>({ path: `/bulk/v1/${type}/export/${exportId}/file.json` });
  }
}

class MarketoBulkImportsApi {
  constructor(private readonly http: HttpClient) {}

  async create(type: "leads" | "customobjects", payload: Record<string, unknown>): Promise<MarketoResponse> {
    return this.http.request({ method: "POST", path: `/bulk/v1/${type}/import.json`, body: payload });
  }
}
