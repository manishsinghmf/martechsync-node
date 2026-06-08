export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonRecord = Record<string, JsonValue>;

export interface Logger {
  debug?(message: string, context?: unknown): void;
  info?(message: string, context?: unknown): void;
  warn?(message: string, context?: unknown): void;
  error?(message: string, context?: unknown): void;
}

export interface RetryConfig {
  attempts?: number;
  backoff?: "fixed" | "exponential";
  initialDelayMs?: number;
  maxDelayMs?: number;
  retryableStatusCodes?: number[];
}

export interface ConnectorRecord {
  id?: string;
  externalId?: string;
  updatedAt?: string | Date;
  data: JsonRecord;
}

export interface Connector {
  system: string;
  fetchChanges?(cursor?: string): Promise<ConnectorRecord[]>;
  upsert?(entityType: string, records: ConnectorRecord[]): Promise<SyncOperationResult[]>;
}

export type SyncMode = "oneWay" | "reverse" | "bidirectional";

export interface SyncOperationResult {
  id?: string | undefined;
  externalId?: string | undefined;
  status: "success" | "failed" | "skipped";
  error?: string | undefined;
}

export type FieldMapping = Record<string, string>;

export type ConflictPolicy = "latestWins" | "salesforceMaster" | "marketoMaster" | "customResolver";

export interface ConflictContext<T extends ConnectorRecord = ConnectorRecord> {
  sourceSystem: string;
  targetSystem: string;
  source: T;
  target: T;
}

export type CustomResolver<T extends ConnectorRecord = ConnectorRecord> = (context: ConflictContext<T>) => Promise<T> | T;

export interface AuditRecord {
  sourceSystem: string;
  destinationSystem: string;
  entityType: string;
  operation: string;
  status: "success" | "failed" | "skipped";
  syncedAt: string;
  externalIds?: string[] | undefined;
  error?: {
    message: string;
    code?: string | undefined;
  } | undefined;
}

export interface AuditTrail {
  record(entry: AuditRecord): Promise<void>;
}

export interface QueueJob<T = unknown> {
  id?: string | undefined;
  name: string;
  payload: T;
  attempts?: number | undefined;
}

export interface QueueAdapter {
  enqueue<T>(job: QueueJob<T>): Promise<string>;
  process<T>(name: string, handler: (payload: T) => Promise<void>): Promise<void>;
}

export interface WebhookEvent<TPayload = JsonRecord> {
  provider: string;
  receivedAt: string;
  payload: TPayload;
  headers?: Record<string, string> | undefined;
}
