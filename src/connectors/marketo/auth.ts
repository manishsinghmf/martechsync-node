import { AuthError } from "../../core/errors.js";
import type { MarketoClientOptions, MarketoToken, TokenCache } from "./types.js";

class MemoryTokenCache implements TokenCache {
  private readonly tokens = new Map<string, MarketoToken>();

  get(key: string): MarketoToken | undefined {
    return this.tokens.get(key);
  }

  set(key: string, token: MarketoToken): void {
    this.tokens.set(key, token);
  }

  delete(key: string): void {
    this.tokens.delete(key);
  }
}

export class MarketoAuthClient {
  private readonly cache: TokenCache;
  private readonly fetchImpl: typeof fetch;
  private readonly cacheKey: string;

  constructor(private readonly options: MarketoClientOptions) {
    this.cache = options.cache ?? new MemoryTokenCache();
    this.fetchImpl = options.fetch ?? fetch;
    this.cacheKey = `${options.identityUrl}:${options.clientId}`;
  }

  /**
   * Business Purpose:
   * Authenticates with Marketo and caches an OAuth access token for API calls.
   *
   * Suitable For:
   * - CRM Integrations
   * - Marketing Automation
   * - CDP Platforms
   *
   * Example:
   * await marketo.auth.connect()
   */
  async connect(forceRefresh = false): Promise<MarketoToken> {
    if (!forceRefresh) {
      const cached = await this.cache.get(this.cacheKey);
      if (cached && cached.expiresAt > Date.now() + 60_000) {
        return cached;
      }
    }

    const url = new URL("/identity/oauth/token", ensureTrailingSlash(this.options.identityUrl));
    url.searchParams.set("grant_type", "client_credentials");
    url.searchParams.set("client_id", this.options.clientId);
    url.searchParams.set("client_secret", this.options.clientSecret);

    const response = await this.fetchImpl(url.toString());
    const payload = (await response.json()) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };

    if (!response.ok || !payload.access_token) {
      throw new AuthError(payload.error_description ?? payload.error ?? "Unable to authenticate with Marketo.");
    }

    const token: MarketoToken = {
      accessToken: payload.access_token,
      expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000
    };

    await this.cache.set(this.cacheKey, token);
    return token;
  }

  async authorizationHeader(): Promise<string> {
    const token = await this.connect();
    return `Bearer ${token.accessToken}`;
  }

  async refresh(): Promise<void> {
    await this.connect(true);
  }
}

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}
