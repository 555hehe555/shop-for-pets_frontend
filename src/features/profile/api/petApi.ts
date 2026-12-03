import { BASE_URL } from "@/config/api";
import { authFetch } from "@/features/auth/api/authFetch";
import { parseApiResponse } from "@/utils/apiError";
import type { PatchedPetRequest, Pet, PetRequest } from "@/types/api";

export async function getPets(): Promise<Pet[]> {
  const response = await authFetch(`${BASE_URL}/pets/`);

  return parseApiResponse<Pet[]>(
    response,
    "Не вдалося завантажити список тварин",
  );
}

export async function getPetById(id: number): Promise<Pet> {
  const response = await authFetch(`${BASE_URL}/pets/${id}/`);

  return parseApiResponse<Pet>(response, "Не вдалося завантажити дані тварини");
}

export async function createPet(inData: PetRequest): Promise<Pet> {
  const response = await authFetch(`${BASE_URL}/pets/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inData),
  });

  return parseApiResponse<Pet>(response, "Не вдалося додати тварину");
}

export async function updatePet(
  id: number,
  inData: PatchedPetRequest,
): Promise<Pet> {
  const response = await authFetch(`${BASE_URL}/pets/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(inData),
  });

  return parseApiResponse<Pet>(response, "Не вдалося оновити дані тварини");
}

export async function deletePet(id: number): Promise<void> {
  const response = await authFetch(`${BASE_URL}/pets/${id}/`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });

  await parseApiResponse<unknown>(response, "Не вдалося видалити тварину");
}
