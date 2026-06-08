import type { JsonValue, Logger, RetryConfig } from "../types.js";
import { AuthError, HttpError } from "./errors.js";
import { RetryEngine } from "./retry.js";

export interface HttpClientOptions {
  baseUrl: string;
  retry?: RetryConfig;
  logger?: Logger;
  fetch?: typeof fetch;
  getAuthHeader?: () => Promise<string | undefined>;
  refreshAuth?: () => Promise<void>;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
}

export class HttpClient {
  private readonly retryEngine: RetryEngine;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: HttpClientOptions) {
    this.retryEngine = new RetryEngine(options.retry);
    this.fetchImpl = options.fetch ?? fetch;
  }

  async request<T = JsonValue>(request: RequestOptions): Promise<T> {
    let refreshedForAuthFailure = false;

    return this.retryEngine.execute(async () => {
      const authHeader = await this.options.getAuthHeader?.();
      const headers: Record<string, string> = {
        ...(request.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(authHeader ? { Authorization: authHeader } : {}),
        ...request.headers
      };

      const init: RequestInit = {
        method: request.method ?? "GET",
        headers
      };
      if (request.body !== undefined) {
        init.body = JSON.stringify(request.body);
      }

      const response = await this.fetchImpl(this.buildUrl(request), init);

      if ((response.status === 401 || response.status === 403) && this.options.refreshAuth && !refreshedForAuthFailure) {
        refreshedForAuthFailure = true;
        await this.options.refreshAuth();
        throw new AuthError(`Authentication failed with status ${response.status}; token refresh requested.`);
      }

      if (!response.ok) {
        throw new HttpError(`HTTP ${response.status} ${response.statusText}`, response.status, await parseBody(response));
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return (await parseBody(response)) as T;
    });
  }

  private buildUrl(request: RequestOptions): string {
    const base = this.options.baseUrl.endsWith("/") ? this.options.baseUrl : `${this.options.baseUrl}/`;
    const url = new URL(request.path.replace(/^\//, ""), base);

    for (const [key, value] of Object.entries(request.query ?? {})) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    return url.toString();
  }
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}
