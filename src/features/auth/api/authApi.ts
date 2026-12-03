import { BASE_URL } from "@/config/api";
import { parseApiResponse } from "@/utils/apiError";
import type {
  CreateCustomUser,
  CreateCustomUserRequest,
  GetCustomUser,
  GetMe,
  PatchedUpdateCustomUserRequest,
  TokenObtainPair,
  TokenObtainPairRequest,
} from "@/types/api";
import { authFetch } from "./authFetch";
import { translateAuthMessage } from "../utils/authError";

export async function loginUser({
  username,
  password,
}: TokenObtainPairRequest): Promise<TokenObtainPair> {
  const response = await fetch(`${BASE_URL}/accounts/login/`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      username: username,
      password: password,
    }),
  });

  const data = await parseApiResponse<TokenObtainPair>(response, {
    fallbackMessage: "Не вдалося увійти. Перевірте логін і пароль.",
    translateMessage: translateAuthMessage,
  });

  localStorage.setItem("refresh", data.refresh);
  localStorage.setItem("access", data.access);

  return data;
}

export async function registrateUser({
  username,
  password,
  email,
}: CreateCustomUserRequest): Promise<CreateCustomUser> {
  const response = await fetch(`${BASE_URL}/users/`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      username: username,
      password: password,
      email: email,
    }),
  });

  return parseApiResponse<CreateCustomUser>(response, {
    fallbackMessage: "Не вдалося створити користувача. Спробуйте ще раз.",
    translateMessage: translateAuthMessage,
  });
}

export async function getMe(): Promise<GetMe> {
  const response = await authFetch(`${BASE_URL}/users/me/`);

  return parseApiResponse<GetMe>(
    response,
    "Не вдалося завантажити дані користувача",
  );
}

export async function updateUser(
  id: number,
  inData: PatchedUpdateCustomUserRequest,
): Promise<GetCustomUser> {
  const response = await authFetch(`${BASE_URL}/users/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inData),
  });

  return parseApiResponse<GetCustomUser>(
    response,
    "Не вдалося зберегти дані користувача",
  );
}
