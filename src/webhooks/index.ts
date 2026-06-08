import type { QueueAdapter, WebhookEvent } from "../types.js";

export interface WebhookHandlerOptions<TPayload = Record<string, unknown>> {
  provider: string;
  queue: QueueAdapter;
  validate?: (payload: unknown, headers?: Record<string, string>) => payload is TPayload;
  jobName?: string;
}

export function createWebhookHandler<TPayload = Record<string, unknown>>(options: WebhookHandlerOptions<TPayload>) {
  return async function handler(payload: unknown, headers?: Record<string, string>): Promise<{ queued: true; jobId: string }> {
    if (options.validate && !options.validate(payload, headers)) {
      throw new Error(`Invalid ${options.provider} webhook payload.`);
    }

    const event: WebhookEvent<TPayload> = {
      provider: options.provider,
      receivedAt: new Date().toISOString(),
      payload: payload as TPayload,
      ...(headers ? { headers } : {})
    };

    const jobId = await options.queue.enqueue({ name: options.jobName ?? `${options.provider}.webhook`, payload: event });
    return { queued: true, jobId };
  };
}
