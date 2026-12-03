import { BASE_URL } from "@/config/api";
import { authFetch } from "@/features/auth/api/authFetch";
import { parseApiResponse } from "@/utils/apiError";
import type { Cart } from "@/types/api";

export async function fetchCartItems(): Promise<Cart[]> {
  const response = await authFetch(`${BASE_URL}/cart/`);

  return parseApiResponse<Cart[]>(response, "Не вдалося завантажити кошик");
}

export async function addCartItem(id: number): Promise<Cart> {
  const response = await authFetch(`${BASE_URL}/cart/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product: id, quantity: 1 }),
  });

  return parseApiResponse<Cart>(response, "Не вдалося додати товар у кошик");
}

export async function removeCartItem(id: number): Promise<void> {
  const response = await authFetch(`${BASE_URL}/cart/${id}`, {
    method: "DELETE",
  });

  await parseApiResponse<unknown>(
    response,
    "Не вдалося видалити товар з кошика",
  );
}

export async function changeCartItemQuantity(
  product: number,
  quantity?: number,
): Promise<Cart> {
  const response = await authFetch(`${BASE_URL}/cart/${product}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity }),
  });

  return parseApiResponse<Cart>(
    response,
    "Не вдалося змінити кількість товару в кошику",
  );
}
