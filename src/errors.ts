/**
 * Error codes and classes match `@deadlock-mods/common` in the Deadlock Mod
 * Manager monorepo, because the `code` field of an error response is part of
 * the contract the app reads.
 */
export enum GenericErrorCode {
  RUNTIME_ERROR = "RUNTIME_ERROR",
  VALIDATION_ERROR = "VALIDATION_ERROR",
  CONFIGURATION_ERROR = "CONFIGURATION_ERROR",
  PROVIDER_ERROR = "PROVIDER_ERROR",
}

export enum ApiErrorCode {
  REQUEST_ERROR = "API_REQUEST_ERROR",
  UNAUTHORIZED_ERROR = "API_UNAUTHORIZED_ERROR",
  FORBIDDEN_ERROR = "API_FORBIDDEN_ERROR",
  RATE_LIMIT_ERROR = "API_RATE_LIMIT_ERROR",
  ENTITY_NOT_FOUND = "API_ENTITY_NOT_FOUND",
}

export abstract class BaseError extends Error {
  abstract readonly code: GenericErrorCode | ApiErrorCode;

  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = new.target.name;
  }
}

export class RuntimeError extends BaseError {
  readonly code = GenericErrorCode.RUNTIME_ERROR;

  constructor(message: string, cause?: unknown) {
    super(`Runtime error: ${message}`, cause);
  }
}

export class ValidationError extends BaseError {
  readonly code = GenericErrorCode.VALIDATION_ERROR;

  constructor(message: string, cause?: unknown) {
    super(`Validation error: ${message}`, cause);
  }
}

export class ConfigurationError extends BaseError {
  readonly code = GenericErrorCode.CONFIGURATION_ERROR;

  constructor(message: string, cause?: unknown) {
    super(`Configuration error: ${message}`, cause);
  }
}

export class ProviderError extends BaseError {
  readonly code = GenericErrorCode.PROVIDER_ERROR;

  constructor(message: string, cause?: unknown) {
    super(`Provider error: ${message}`, cause);
  }
}

export class UnauthorizedError extends BaseError {
  readonly code = ApiErrorCode.UNAUTHORIZED_ERROR;
  readonly status = 401;

  constructor(message = "Authentication required", cause?: unknown) {
    super(message, cause);
  }
}

export class ForbiddenError extends BaseError {
  readonly code = ApiErrorCode.FORBIDDEN_ERROR;
  readonly status = 403;

  constructor(message = "Forbidden", cause?: unknown) {
    super(message, cause);
  }
}

export class NotFoundError extends BaseError {
  readonly code = ApiErrorCode.ENTITY_NOT_FOUND;
  readonly status = 404;

  constructor(message = "Not found", cause?: unknown) {
    super(message, cause);
  }
}

export class RateLimitError extends BaseError {
  readonly code = ApiErrorCode.RATE_LIMIT_ERROR;
  readonly status = 429;

  constructor(message = "Too many failed attempts, try again later") {
    super(message);
  }
}

export class UnsupportedMediaTypeError extends BaseError {
  readonly code = ApiErrorCode.REQUEST_ERROR;
  readonly status = 415;
}

export class LimitReachedError extends BaseError {
  readonly code = ApiErrorCode.REQUEST_ERROR;
  readonly status = 409;
}
