import type { Logger, RetryConfig } from "../../types.js";

export interface TokenCache {
  get(key: string): Promise<MarketoToken | undefined> | MarketoToken | undefined;
  set(key: string, token: MarketoToken): Promise<void> | void;
  delete?(key: string): Promise<void> | void;
}

export interface MarketoToken {
  accessToken: string;
  expiresAt: number;
}

export interface MarketoClientOptions {
  clientId: string;
  clientSecret: string;
  identityUrl: string;
  restUrl: string;
  cache?: TokenCache;
  retry?: RetryConfig;
  logger?: Logger;
  fetch?: typeof fetch;
}

export interface MarketoLeadInput {
  id?: number | string;
  email?: string;
  [field: string]: unknown;
}

export interface MarketoResponse<T = unknown> {
  requestId?: string;
  success: boolean;
  result?: T[];
  errors?: Array<{ code: string; message: string }>;
}

export interface BulkExportJob {
  exportId: string;
  status?: string;
  fileSize?: number;
  fileChecksum?: string;
}
