import type { QueueAdapter, QueueJob } from "../types.js";
import { QueueProviderError } from "../core/errors.js";

export interface QueueProcessorOptions {
  provider: "memory" | "bullmq" | "sqs" | "rabbitmq";
  adapter?: QueueAdapter;
}

export class QueueProcessor implements QueueAdapter {
  private readonly adapter: QueueAdapter;

  constructor(options: QueueProcessorOptions) {
    this.adapter = options.adapter ?? createDefaultAdapter(options.provider);
  }

  enqueue<T>(job: QueueJob<T>): Promise<string> {
    return this.adapter.enqueue(job);
  }

  process<T>(name: string, handler: (payload: T) => Promise<void>): Promise<void> {
    return this.adapter.process(name, handler);
  }
}

export class MemoryQueueAdapter implements QueueAdapter {
  private readonly jobs: QueueJob[] = [];

  async enqueue<T>(job: QueueJob<T>): Promise<string> {
    const id = job.id ?? crypto.randomUUID();
    this.jobs.push({ ...job, id });
    return id;
  }

  async process<T>(name: string, handler: (payload: T) => Promise<void>): Promise<void> {
    const matching = this.jobs.filter((job) => job.name === name);
    await Promise.all(matching.map((job) => handler(job.payload as T)));
  }
}

function createDefaultAdapter(provider: QueueProcessorOptions["provider"]): QueueAdapter {
  if (provider === "memory") {
    return new MemoryQueueAdapter();
  }

  throw new QueueProviderError(`${provider} support is exposed through QueueAdapter. Install the provider package and pass an adapter instance.`);
}
