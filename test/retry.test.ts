import { describe, expect, it, vi } from "vitest";
import { HttpError, RetryEngine } from "../src/index.js";

describe("RetryEngine", () => {
  it("retries retryable HTTP failures", async () => {
    const retry = new RetryEngine({ attempts: 2, initialDelayMs: 1 });
    const operation = vi.fn().mockRejectedValueOnce(new HttpError("rate limited", 429)).mockResolvedValueOnce("ok");

    await expect(retry.execute(operation)).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-retryable HTTP failures", async () => {
    const retry = new RetryEngine({ attempts: 3, initialDelayMs: 1 });
    const operation = vi.fn().mockRejectedValue(new HttpError("bad request", 400));

    await expect(retry.execute(operation)).rejects.toBeInstanceOf(HttpError);
    expect(operation).toHaveBeenCalledOnce();
  });
});
