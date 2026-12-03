import {
  ApiError,
  getApiErrorMessage,
  type ApiFieldErrors,
} from "@/utils/apiError";

export type AuthFieldErrors = ApiFieldErrors;

export type AuthOperation = "login" | "registration";

const FIELD_LABELS: Record<string, string> = {
  username: "Ім'я користувача",
  email: "Email",
  password: "Пароль",
  pass: "Пароль",
  pass1: "Пароль",
  pass2: "Підтвердження пароля",
};

const BACKEND_MESSAGE_TRANSLATIONS: Record<string, string> = {
  "This field is required.": "Це поле обов'язкове.",
  "This field may not be blank.": "Це поле не може бути порожнім.",
  "This field may not be null.": "Це поле не може бути порожнім.",
  "Enter a valid email address.": "Введіть коректну email-адресу.",
  "A user with that username already exists.":
    "Користувач з таким іменем уже існує.",
  "A user with that email already exists.":
    "Користувач з такою email-адресою вже існує.",
  "Enter a valid username. This value may contain only letters, numbers, and @/./+/-/_ characters.":
    "Введіть коректне ім'я користувача. Дозволені лише літери, цифри та символи @/./+/-/_.",
  "This password is too short. It must contain at least 8 characters.":
    "Пароль занадто короткий. Він має містити щонайменше 8 символів.",
  "This password is too common.": "Пароль занадто простий.",
  "This password is entirely numeric.":
    "Пароль не може складатися лише з цифр.",
  "The password is too similar to the username.":
    "Пароль занадто схожий на ім'я користувача.",
  "Invalid credentials.": "Неправильний логін або пароль.",
  "No active account found with the given credentials":
    "Неправильний логін або пароль.",
  "No active account found with the given credentials.":
    "Неправильний логін або пароль.",
};

/** Form fields for each auth operation. */
const FORM_FIELDS: Record<AuthOperation, string[]> = {
  login: ["username", "pass"],
  registration: ["username", "pass1", "pass2", "email"],
};

/** Backend field name -> form field name. */
const FORM_FIELD_ALIASES: Record<AuthOperation, Record<string, string>> = {
  login: { password: "pass" },
  registration: { password: "pass1" },
};

export function translateAuthMessage(message: string): string {
  return BACKEND_MESSAGE_TRANSLATIONS[message.trim()] ?? message;
}

function formatFieldErrors(fieldErrors: AuthFieldErrors): string {
  return Object.entries(fieldErrors)
    .map(([field, messages]) => {
      const label = FIELD_LABELS[field] ?? `Поле «${field}»`;

      return `${label}: ${messages.join(" ")}`;
    })
    .join("; ");
}

function getErrorMessageForOperation(operation: AuthOperation): string {
  return operation === "login"
    ? "Не вдалося увійти. Спробуйте ще раз."
    : "Не вдалося зареєструватися. Спробуйте ще раз.";
}

/** Map backend field errors onto the fields of the current auth form. */
export function getAuthFieldErrors(
  error: unknown,
  operation: AuthOperation,
): Record<string, string> {
  if (!(error instanceof ApiError)) {
    return {};
  }

  const allowedFields = FORM_FIELDS[operation];
  const aliases = FORM_FIELD_ALIASES[operation];
  const result: Record<string, string> = {};

  Object.entries(error.fieldErrors).forEach(([field, messages]) => {
    const targetField = aliases[field] ?? field;

    if (!allowedFields.includes(targetField)) {
      return;
    }

    const message = messages.map(translateAuthMessage).join(" ");

    if (message) {
      result[targetField] = message;
    }
  });

  return result;
}

/** General, user-facing message for an auth failure. */
export function getAuthErrorMessage(
  error: unknown,
  operation: AuthOperation,
): string {
  const genericMessage = getErrorMessageForOperation(operation);

  if (!(error instanceof ApiError)) {
    return getApiErrorMessage(error, genericMessage);
  }

  if (error.status === 401) {
    return operation === "login"
      ? "Неправильний логін або пароль. Перевірте введені дані."
      : "Реєстрація виконана, але автоматичний вхід не вдався. Спробуйте увійти вручну.";
  }

  if (error.isStatus(400, 422)) {
    const fieldErrors = formatFieldErrors(error.fieldErrors);

    if (fieldErrors) {
      return `Перевірте введені дані. ${fieldErrors}`;
    }

    if (error.detail) {
      return `Перевірте введені дані. ${error.detail}`;
    }

    return "Перевірте введені дані та спробуйте ще раз.";
  }

  return error.detail ?? error.message ?? genericMessage;
}

export interface AuthFormErrors {
  /** Per-field messages, keyed by form field name. */
  fieldErrors: Record<string, string>;
  /** General message not bound to a specific field. */
  formError?: string;
}

/**
 * Combines field-level and general errors for an auth form.
 * When field errors exist, only the general `detail` (if any) is returned as
 * `formError` so the same message is not duplicated.
 */
export function getAuthFormErrors(
  error: unknown,
  operation: AuthOperation,
): AuthFormErrors {
  if (!(error instanceof ApiError) || !error.isHttpError) {
    return {
      fieldErrors: {},
      formError: getApiErrorMessage(
        error,
        getErrorMessageForOperation(operation),
      ),
    };
  }

  const fieldErrors = getAuthFieldErrors(error, operation);

  if (Object.keys(fieldErrors).length === 0) {
    return { fieldErrors, formError: getAuthErrorMessage(error, operation) };
  }

  return {
    fieldErrors,
    formError: error.detail ? translateAuthMessage(error.detail) : undefined,
  };
}
