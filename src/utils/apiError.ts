/**
 * Centralized, typed API error handling.
 *
 * All API modules should convert failed responses with `parseApiResponse` /
 * `createApiErrorFromResponse` instead of throwing ad-hoc `Error` instances.
 */

export type ApiErrorKind = "http" | "network" | "parse" | "unexpected";

/** Field name -> list of human readable messages. */
export type ApiFieldErrors = Record<string, string[]>;

export interface ApiErrorOptions {
  kind: ApiErrorKind;
  message: string;
  /** HTTP status when the error comes from a response. */
  status?: number;
  /** Optional machine readable code returned by the backend. */
  code?: string;
  /** Message explicitly returned by the backend (before any fallback). */
  detail?: string;
  fieldErrors?: ApiFieldErrors;
  /** Original thrown value, kept for debugging. */
  cause?: unknown;
}

export const GENERIC_API_ERROR_MESSAGE =
  "Сталася непередбачена помилка. Спробуйте ще раз.";
export const NETWORK_ERROR_MESSAGE =
  "Не вдалося з'єднатися із сервером. Перевірте мережеве з'єднання та спробуйте ще раз.";
export const INVALID_RESPONSE_MESSAGE =
  "Сервер повернув некоректну відповідь. Спробуйте ще раз пізніше.";

const STATUS_MESSAGES: Record<number, string> = {
  400: "Некоректний запит. Перевірте введені дані.",
  401: "Потрібна авторизація. Увійдіть у систему та спробуйте ще раз.",
  403: "У вас немає доступу до цієї дії.",
  404: "Запитуваний ресурс не знайдено.",
  405: "Ця дія не підтримується сервером.",
  409: "Виник конфлікт із поточним станом даних. Оновіть сторінку та спробуйте ще раз.",
  422: "Введені дані не пройшли перевірку. Перевірте правильність заповнення.",
  429: "Забагато запитів. Зачекайте трохи та спробуйте ще раз.",
  500: "Внутрішня помилка сервера. Спробуйте пізніше.",
  502: "Сервер тимчасово недоступний. Спробуйте пізніше.",
  503: "Сервер тимчасово недоступний. Спробуйте пізніше.",
  504: "Сервер не відповів вчасно. Спробуйте пізніше.",
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly detail?: string;
  readonly fieldErrors: ApiFieldErrors;

  constructor({
    kind,
    message,
    status,
    code,
    detail,
    fieldErrors,
    cause,
  }: ApiErrorOptions) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.fieldErrors = fieldErrors ?? {};
  }

  get isHttpError(): boolean {
    return this.kind === "http";
  }

  get hasFieldErrors(): boolean {
    return Object.keys(this.fieldErrors).length > 0;
  }

  isStatus(...statuses: number[]): boolean {
    return this.status !== undefined && statuses.includes(this.status);
  }

  getFieldErrors(field: string): string[] {
    return this.fieldErrors[field] ?? [];
  }

  getFieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const MESSAGE_KEYS = new Set([
  "detail",
  "message",
  "error",
  "error_description",
  "non_field_errors",
  "nonFieldErrors",
]);

const CONTAINER_KEYS = new Set([
  "errors",
  "field_errors",
  "fieldErrors",
  "fields",
  "violations",
]);

function isPlainMessageKey(key: string): boolean {
  return MESSAGE_KEYS.has(key);
}

function limitText(text: string, maxLength = 200): string {
  const normalized = text.replace(/\s+/g, " ").trim();

  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength).trimEnd()}…`
    : normalized;
}

/** Converts an arbitrary JSON value into a flat list of messages. */
function toStringList(value: unknown): string[] {
  if (typeof value === "string") {
    const trimmed = value.trim();

    return trimmed ? [trimmed] : [];
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return [String(value)];
  }

  if (Array.isArray(value)) {
    return value.flatMap(toStringList);
  }

  if (isRecord(value)) {
    return Object.values(value).flatMap(toStringList);
  }

  return [];
}

interface ParsedErrorPayload {
  detail?: string;
  fieldErrors: ApiFieldErrors;
  code?: string;
}

/**
 * Understands the common error payloads we can expect from the backend:
 * - `{ "detail": "..." }`, `{ "message": "..." }`, `{ "error": "..." }`
 * - DRF validation errors: `{ "email": ["..."], "non_field_errors": ["..."] }`
 * - wrapped errors: `{ "errors": { ... } }` / `{ "errors": ["..."] }`
 * - lists: `[{ "field": "email", "message": "..." }]`
 * - plain strings / arrays of strings.
 */
function parseErrorPayload(payload: unknown): ParsedErrorPayload {
  const messages: string[] = [];
  const fieldErrors: ApiFieldErrors = {};
  let code: string | undefined;

  function pushFieldError(field: string, value: unknown) {
    const fieldMessages = toStringList(value);

    if (fieldMessages.length === 0) {
      return;
    }

    fieldErrors[field] = [...(fieldErrors[field] ?? []), ...fieldMessages];
  }

  function readContainer(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach((entry) => {
        if (isRecord(entry) && typeof entry.message === "string") {
          const field = entry.field ?? entry.property ?? entry.name;

          if (typeof field === "string" && field) {
            pushFieldError(field, entry.message);
            return;
          }
        }

        if (isRecord(entry)) {
          readEntries(entry, true);
          return;
        }

        messages.push(...toStringList(entry));
      });
      return;
    }

    if (isRecord(value)) {
      readEntries(value, true);
      return;
    }

    messages.push(...toStringList(value));
  }

  function readEntries(record: Record<string, unknown>, asFields: boolean) {
    Object.entries(record).forEach(([key, value]) => {
      if (key === "code") {
        if (typeof value === "string" && !code) {
          code = value;
        }
        return;
      }

      if (key === "status" || key === "statusCode") {
        return;
      }

      if (isPlainMessageKey(key)) {
        messages.push(...toStringList(value));
        return;
      }

      if (CONTAINER_KEYS.has(key)) {
        readContainer(value);
        return;
      }

      if (asFields) {
        pushFieldError(key, value);
        return;
      }

      messages.push(...toStringList(value));
    });
  }

  if (Array.isArray(payload)) {
    readContainer(payload);
  } else if (isRecord(payload)) {
    readEntries(payload, true);
  } else {
    messages.push(...toStringList(payload));
  }

  const uniqueMessages = [...new Set(messages)];

  return {
    detail: uniqueMessages.length ? uniqueMessages.join(" ") : undefined,
    fieldErrors,
    code,
  };
}

function looksLikeMarkup(text: string): boolean {
  return /^<[a-z!/?]/i.test(text);
}

export interface ParseApiResponseOptions {
  /** Shown when the backend does not provide a usable message. */
  fallbackMessage?: string;
  /** Optional mapper for backend messages (e.g. localization). */
  translateMessage?: (message: string) => string;
}

function resolveOptions(
  options: string | ParseApiResponseOptions | undefined,
): ParseApiResponseOptions {
  if (typeof options === "string") {
    return { fallbackMessage: options };
  }

  return options ?? {};
}

/**
 * Reads the response body exactly once and builds a normalized `ApiError`.
 * The HTTP status is always preserved, even when the body is empty,
 * is not JSON or cannot be parsed.
 */
export async function createApiErrorFromResponse(
  response: Response,
  options?: string | ParseApiResponseOptions,
): Promise<ApiError> {
  const { fallbackMessage, translateMessage } = resolveOptions(options);
  const status = response.status;
  const translate = (message: string) =>
    translateMessage ? translateMessage(message) : message;

  let rawBody: string;

  try {
    rawBody = await response.text();
  } catch (cause) {
    return new ApiError({
      kind: "http",
      status,
      message:
        fallbackMessage ?? STATUS_MESSAGES[status] ?? GENERIC_API_ERROR_MESSAGE,
      cause,
    });
  }

  const trimmedBody = rawBody.trim();
  let payload: unknown;
  let bodyIsJson = false;

  if (trimmedBody) {
    try {
      payload = JSON.parse(trimmedBody);
      bodyIsJson = true;
    } catch {
      bodyIsJson = false;
    }
  }

  const parsed = bodyIsJson
    ? parseErrorPayload(payload)
    : { fieldErrors: {} as ApiFieldErrors };

  const plainTextMessage =
    !bodyIsJson && trimmedBody && !looksLikeMarkup(trimmedBody)
      ? limitText(trimmedBody)
      : undefined;

  const detail = parsed.detail ?? plainTextMessage;
  const translatedDetail = detail ? translate(detail) : undefined;

  const translatedFieldErrors: ApiFieldErrors = {};

  Object.entries(parsed.fieldErrors).forEach(([field, messages]) => {
    translatedFieldErrors[field] = [...new Set(messages.map(translate))];
  });

  return new ApiError({
    kind: "http",
    status,
    detail: translatedDetail,
    message:
      translatedDetail ??
      STATUS_MESSAGES[status] ??
      fallbackMessage ??
      GENERIC_API_ERROR_MESSAGE,
    code: parsed.code,
    fieldErrors: translatedFieldErrors,
  });
}

/**
 * Parses a successful response body or throws a normalized `ApiError`.
 * The body is consumed only once, so callers must not read `response.json()`
 * themselves.
 */
export async function parseApiResponse<T>(
  response: Response,
  options?: string | ParseApiResponseOptions,
): Promise<T> {
  if (!response.ok) {
    throw await createApiErrorFromResponse(response, options);
  }

  const { fallbackMessage } = resolveOptions(options);

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  let rawBody: string;

  try {
    rawBody = await response.text();
  } catch (cause) {
    throw new ApiError({
      kind: "parse",
      status: response.status,
      message: fallbackMessage ?? INVALID_RESPONSE_MESSAGE,
      cause,
    });
  }

  if (!rawBody.trim()) {
    return undefined as T;
  }

  try {
    return JSON.parse(rawBody) as T;
  } catch (cause) {
    throw new ApiError({
      kind: "parse",
      status: response.status,
      message: INVALID_RESPONSE_MESSAGE,
      cause,
    });
  }
}

/**
 * Turns any thrown value into an `ApiError`, distinguishing network failures
 * (fetch rejects with `TypeError`), malformed payloads (`SyntaxError`),
 * cancelled requests and unexpected exceptions.
 */
export function normalizeApiError(
  error: unknown,
  fallbackMessage: string = GENERIC_API_ERROR_MESSAGE,
): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof DOMException) {
    if (error.name === "AbortError") {
      return new ApiError({
        kind: "unexpected",
        message: "Запит скасовано.",
        cause: error,
      });
    }

    if (error.name === "TimeoutError") {
      return new ApiError({
        kind: "network",
        message:
          "Перевищено час очікування відповіді сервера. Спробуйте ще раз.",
        cause: error,
      });
    }
  }

  if (error instanceof SyntaxError) {
    return new ApiError({
      kind: "parse",
      message: INVALID_RESPONSE_MESSAGE,
      cause: error,
    });
  }

  if (error instanceof TypeError) {
    return new ApiError({
      kind: "network",
      message: NETWORK_ERROR_MESSAGE,
      cause: error,
    });
  }

  return new ApiError({
    kind: "unexpected",
    message: fallbackMessage,
    cause: error,
  });
}

/** Safe user-facing message for any thrown value. */
export function getApiErrorMessage(
  error: unknown,
  fallbackMessage?: string,
): string {
  return normalizeApiError(error, fallbackMessage).message;
}

/** Field errors attached to an error (empty for non-API errors). */
export function getApiFieldErrors(error: unknown): ApiFieldErrors {
  return isApiError(error) ? error.fieldErrors : {};
}
