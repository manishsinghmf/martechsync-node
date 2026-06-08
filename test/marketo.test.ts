import { describe, expect, it, vi } from "vitest";
import { HttpError, MarketoClient } from "../src/index.js";

const jsonResponse = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" }, ...init });

describe("MarketoClient", () => {
  it("connects and caches access tokens", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: "token-1", expires_in: 3600 }));
    const marketo = new MarketoClient({
      clientId: "id",
      clientSecret: "secret",
      identityUrl: "https://identity.example.com",
      restUrl: "https://rest.example.com",
      fetch: fetchMock as unknown as typeof fetch
    });

    await marketo.auth.connect();
    await marketo.auth.connect();

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("uses bearer auth and builds People upsert requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-1", expires_in: 3600 }))
      .mockResolvedValueOnce(jsonResponse({ success: true, result: [{ id: 123 }] }));

    const marketo = new MarketoClient({
      clientId: "id",
      clientSecret: "secret",
      identityUrl: "https://identity.example.com",
      restUrl: "https://rest.example.com",
      fetch: fetchMock as unknown as typeof fetch
    });

    await marketo.people.upsert({ email: "ada@example.com", firstName: "Ada" });

    const [, requestInit] = fetchMock.mock.calls[1]!;
    expect(fetchMock.mock.calls[1]![0]).toBe("https://rest.example.com/rest/v1/leads.json");
    expect((requestInit as RequestInit).headers).toMatchObject({ Authorization: "Bearer token-1" });
    expect(JSON.parse((requestInit as RequestInit).body as string)).toEqual({
      action: "createOrUpdate",
      lookupField: "email",
      input: [{ email: "ada@example.com", firstName: "Ada" }]
    });
  });

  it("refreshes a token after auth failure and retries", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-1", expires_in: 3600 }))
      .mockResolvedValueOnce(jsonResponse({ success: false }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-2", expires_in: 3600 }))
      .mockResolvedValueOnce(jsonResponse({ success: true, result: [{ id: 123 }] }));

    const marketo = new MarketoClient({
      clientId: "id",
      clientSecret: "secret",
      identityUrl: "https://identity.example.com",
      restUrl: "https://rest.example.com",
      retry: { attempts: 2, initialDelayMs: 1 },
      fetch: fetchMock as unknown as typeof fetch
    });

    await expect(marketo.people.findByEmail("ada@example.com")).resolves.toMatchObject({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect((fetchMock.mock.calls[3]![1] as RequestInit).headers).toMatchObject({ Authorization: "Bearer token-2" });
  });

  it("does not retry non-retryable People API failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ access_token: "token-1", expires_in: 3600 }))
      .mockResolvedValueOnce(jsonResponse({ success: false }, { status: 400 }));

    const marketo = new MarketoClient({
      clientId: "id",
      clientSecret: "secret",
      identityUrl: "https://identity.example.com",
      restUrl: "https://rest.example.com",
      retry: { attempts: 3, initialDelayMs: 1 },
      fetch: fetchMock as unknown as typeof fetch
    });

    await expect(marketo.people.findById(123)).rejects.toBeInstanceOf(HttpError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
