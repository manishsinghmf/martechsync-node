import type { RetryConfig } from "../types.js";
import { AuthError, HttpError } from "./errors.js";

export interface RetryAttemptContext {
  attempt: number;
  error: unknown;
  delayMs: number;
}

export class RetryEngine {
  private readonly attempts: number;
  private readonly backoff: "fixed" | "exponential";
  private readonly initialDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly retryableStatusCodes: Set<number>;

  constructor(config: RetryConfig = {}) {
    this.attempts = config.attempts ?? 3;
    this.backoff = config.backoff ?? "exponential";
    this.initialDelayMs = config.initialDelayMs ?? 250;
    this.maxDelayMs = config.maxDelayMs ?? 8_000;
    this.retryableStatusCodes = new Set(config.retryableStatusCodes ?? [408, 409, 425, 429, 500, 502, 503, 504]);
  }

  async execute<T>(operation: () => Promise<T>, onRetry?: (context: RetryAttemptContext) => Promise<void> | void): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.attempts; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        if (attempt >= this.attempts || !this.shouldRetry(error)) {
          throw error;
        }

        const delayMs = this.delayForAttempt(attempt, error);
        await onRetry?.({ attempt, error, delayMs });
        await sleep(delayMs);
      }
    }

    throw lastError;
  }

  shouldRetry(error: unknown): boolean {
    if (error instanceof HttpError) {
      return this.retryableStatusCodes.has(error.status);
    }

    return error instanceof AuthError || error instanceof TypeError || error instanceof DOMException;
  }

  delayForAttempt(attempt: number, error?: unknown): number {
    if (error instanceof HttpError && typeof error.responseBody === "object" && error.responseBody !== null) {
      const retryAfter = (error.responseBody as { retryAfterMs?: unknown }).retryAfterMs;
      if (typeof retryAfter === "number") {
        return Math.min(retryAfter, this.maxDelayMs);
      }
    }

    const rawDelay = this.backoff === "fixed" ? this.initialDelayMs : this.initialDelayMs * 2 ** (attempt - 1);
    return Math.min(rawDelay, this.maxDelayMs);
  }
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
