/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import {
  ApiError,
  createApiErrorFromResponse,
  getApiErrorMessage,
  getApiFieldErrors,
  normalizeApiError,
  parseApiResponse,
} from "./apiError.ts";

function jsonResponse(
  status: number,
  body: unknown,
  statusText = "Error",
): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

test("HTTP 400 with DRF field errors", async () => {
  const response = jsonResponse(400, {
    username: ["This field may not be blank."],
    email: ["Enter a valid email address."],
  });

  const error = await createApiErrorFromResponse(response);

  assert.equal(error.kind, "http");
  assert.equal(error.status, 400);
  assert.equal(error.isStatus(400), true);
  assert.equal(error.hasFieldErrors, true);
  assert.deepEqual(error.getFieldErrors("username"), [
    "This field may not be blank.",
  ]);
  assert.equal(error.getFieldError("email"), "Enter a valid email address.");
  assert.match(error.message, /перевірте/i);
});

test("HTTP 400 with explicit detail is used as message", async () => {
  const error = await createApiErrorFromResponse(
    jsonResponse(400, { detail: "Invalid request body." }),
  );

  assert.equal(error.status, 400);
  assert.equal(error.detail, "Invalid request body.");
  assert.equal(error.message, "Invalid request body.");
  assert.equal(error.hasFieldErrors, false);
});

test("HTTP 401 keeps detail, code and non_field_errors", async () => {
  const error = await createApiErrorFromResponse(
    jsonResponse(401, {
      detail: "No active account found with the given credentials",
      code: "no_active_account",
      non_field_errors: ["Unable to log in."],
    }),
  );

  assert.equal(error.status, 401);
  assert.equal(error.code, "no_active_account");
  assert.equal(
    error.message,
    "No active account found with the given credentials Unable to log in.",
  );
  assert.equal(error.hasFieldErrors, false);
});

test("HTTP 403 without backend message falls back to the status text", async () => {
  const error = await createApiErrorFromResponse(
    new Response(null, { status: 403 }),
  );

  assert.equal(error.status, 403);
  assert.match(error.message, /доступу/i);
});

test("HTTP 404 with plain text body", async () => {
  const error = await createApiErrorFromResponse(
    new Response("Not found", { status: 404 }),
  );

  assert.equal(error.status, 404);
  assert.equal(error.message, "Not found");
});

test("HTTP 422 with nested validation errors", async () => {
  const error = await createApiErrorFromResponse(
    jsonResponse(422, {
      errors: {
        field_errors: {
          pet_name: ["Це поле обов'язкове.", "Максимум 100 символів."],
        },
        non_field_errors: ["Запис уже існує."],
      },
    }),
  );

  assert.equal(error.status, 422);
  assert.deepEqual(error.getFieldErrors("pet_name"), [
    "Це поле обов'язкове.",
    "Максимум 100 символів.",
  ]);
  assert.equal(error.detail, "Запис уже існує.");
});

test("HTTP 422 with RFC-style violations list", async () => {
  const error = await createApiErrorFromResponse(
    jsonResponse(422, {
      errors: [
        { field: "email", message: "Невірний формат." },
        { message: "Загальна помилка валідації." },
      ],
    }),
  );

  assert.equal(error.getFieldError("email"), "Невірний формат.");
  assert.equal(error.detail, "Загальна помилка валідації.");
});

test("HTTP 500 with HTML body does not leak markup", async () => {
  const error = await createApiErrorFromResponse(
    new Response("<html><body>Internal Server Error</body></html>", {
      status: 500,
    }),
  );

  assert.equal(error.status, 500);
  assert.doesNotMatch(error.message, /<html>/);
  assert.match(error.message, /помилка сервера/i);
});

test("empty error body preserves the HTTP status", async () => {
  const error = await createApiErrorFromResponse(
    new Response("", { status: 500 }),
  );

  assert.equal(error.status, 500);
  assert.equal(error.kind, "http");
  assert.ok(error.message.length > 0);
});

test("malformed JSON body preserves the HTTP status", async () => {
  const error = await createApiErrorFromResponse(
    new Response('{"detail": "broken', { status: 400 }),
  );

  assert.equal(error.status, 400);
  assert.equal(error.kind, "http");
  assert.ok(error.message.length > 0);
});

test("response body is read only once", async () => {
  const response = jsonResponse(400, { detail: "Bad request" });
  const error = await createApiErrorFromResponse(response);

  assert.equal(response.bodyUsed, true);
  assert.equal(error.detail, "Bad request");
});

test("optional message translation is applied to detail and fields", async () => {
  const error = await createApiErrorFromResponse(
    jsonResponse(400, {
      detail: "This field is required.",
      username: ["This field is required."],
    }),
    { translateMessage: (message) => `translated: ${message}` },
  );

  assert.equal(error.detail, "translated: This field is required.");
  assert.deepEqual(error.getFieldErrors("username"), [
    "translated: This field is required.",
  ]);
});

test("network failure is normalized with its own kind", () => {
  const error = normalizeApiError(new TypeError("Failed to fetch"));

  assert.equal(error.kind, "network");
  assert.equal(error.status, undefined);
  assert.match(error.message, /з'єднатися/i);
});

test("unexpected exceptions do not leak technical details", () => {
  const original = new Error("Cannot read properties of undefined");

  const error = normalizeApiError(original, "Не вдалося виконати дію");

  assert.equal(error.kind, "unexpected");
  assert.equal(error.message, "Не вдалося виконати дію");
  assert.equal(error.cause, original);
  assert.equal(
    getApiErrorMessage(original, "Не вдалося виконати дію"),
    error.message,
  );
});

test("malformed payloads are normalized as parse errors", () => {
  const error = normalizeApiError(new SyntaxError("Unexpected token"));

  assert.equal(error.kind, "parse");
});

test("ApiError instances pass through normalization unchanged", () => {
  const original = new ApiError({
    kind: "http",
    status: 409,
    message: "Conflict",
  });

  assert.equal(normalizeApiError(original), original);
  assert.deepEqual(getApiFieldErrors(original), {});
  assert.deepEqual(getApiFieldErrors(new Error("plain")), {});
});

test("parseApiResponse returns the parsed body on success", async () => {
  const data = await parseApiResponse<{ id: number }>(
    jsonResponse(200, { id: 7 }),
  );

  assert.deepEqual(data, { id: 7 });
});

test("parseApiResponse returns undefined for empty 204 responses", async () => {
  const data = await parseApiResponse<undefined>(
    new Response(null, { status: 204 }),
  );

  assert.equal(data, undefined);
});

test("parseApiResponse throws a normalized error for failed responses", async () => {
  await assert.rejects(
    () => parseApiResponse(jsonResponse(404, { detail: "Not found" })),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 404);
      assert.equal(error.message, "Not found");
      return true;
    },
  );
});

test("parseApiResponse reports malformed success bodies as parse errors", async () => {
  await assert.rejects(
    () => parseApiResponse(new Response("not json", { status: 200 })),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.kind, "parse");
      assert.equal(error.status, 200);
      return true;
    },
  );
});
