import { BASE_URL } from "@/config/api";
import { authFetch } from "@/features/auth/api/authFetch";
import { parseApiResponse } from "@/utils/apiError";
import type { FavouriteProduct } from "@/types/api";

export async function fetchFavouriteItems(): Promise<FavouriteProduct[]> {
  const response = await authFetch(`${BASE_URL}/favourites/`);

  return parseApiResponse<FavouriteProduct[]>(
    response,
    "Не вдалося завантажити обрані товари",
  );
}

export async function addFavouriteItem(id: number): Promise<void> {
  const response = await authFetch(`${BASE_URL}/favourites/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product: id }),
  });

  await parseApiResponse<unknown>(
    response,
    "Не вдалося додати товар до обраного",
  );
}

export async function getFavouriteProductsById(
  id: number,
): Promise<FavouriteProduct> {
  const response = await authFetch(`${BASE_URL}/favourites/${id}`);

  return parseApiResponse<FavouriteProduct>(
    response,
    "Не вдалося завантажити обраний товар",
  );
}

export async function removeFavouriteItem(id: number): Promise<void> {
  const response = await authFetch(`${BASE_URL}/favourites/${id}`, {
    method: "DELETE",
  });

  await parseApiResponse<unknown>(
    response,
    "Не вдалося видалити товар з обраного",
  );
}
