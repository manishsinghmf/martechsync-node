export class MartechSyncError extends Error {
  constructor(message: string, public readonly code: string, public readonly cause?: unknown) {
    super(message);
    this.name = "MartechSyncError";
  }
}

export class HttpError extends MartechSyncError {
  constructor(
    message: string,
    public readonly status: number,
    public readonly responseBody?: unknown,
    cause?: unknown
  ) {
    super(message, "HTTP_ERROR", cause);
    this.name = "HttpError";
  }
}

export class AuthError extends MartechSyncError {
  constructor(message: string, cause?: unknown) {
    super(message, "AUTH_ERROR", cause);
    this.name = "AuthError";
  }
}

export class QueueProviderError extends MartechSyncError {
  constructor(message: string, cause?: unknown) {
    super(message, "QUEUE_PROVIDER_ERROR", cause);
    this.name = "QueueProviderError";
  }
}
