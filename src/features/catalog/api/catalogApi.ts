import { BASE_URL } from "@/config/api";
import { parseApiResponse } from "@/utils/apiError";
import type { Brand, Category, Product, Species } from "@/types/api";

export type ProductFiltersParams = {
  search?: string;
  species?: string[];
  categories?: string[];
  brands?: string[];

  page?: number;
  page_size?: number;
};

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export async function fetchProducts(
  params: ProductFiltersParams = {},
): Promise<PaginatedResponse<Product>> {
  const query = new URLSearchParams();
  if (params.search) {
    query.append("search", params.search);
  }
  if (params.species?.length) {
    query.append("species__name__in", params.species.join(","));
  }
  if (params.categories?.length) {
    query.append("category__name__in", params.categories.join(","));
  }
  if (params.brands?.length) {
    query.append("brand__name__in", params.brands.join(","));
  }
  if (params.page) {
    query.append("page", params.page.toString());
  }
  if (params.page_size) {
    query.append("page_size", params.page_size.toString());
  }

  const queryString = query.toString();

  const url = queryString
    ? `${BASE_URL}/products/?${queryString}`
    : `${BASE_URL}/products/`;

  const response = await fetch(url);

  return parseApiResponse<PaginatedResponse<Product>>(
    response,
    "Не вдалося завантажити список товарів",
  );
}

export async function fetchProductById(id: number): Promise<Product> {
  const response = await fetch(`${BASE_URL}/products/${id}`);

  if (!response.ok) {
    throw new Error(`Не вдалося завантажити товар з id ${id}`);
  }

  return parseApiResponse<Product>(response, "Не вдалося завантажити товар");
}

export async function fetchBrands(): Promise<Brand[]> {
  const response = await fetch(`${BASE_URL}/brands/`);

  if (!response.ok) {
    throw new Error("Не вдалося завантажити бренди");
  }

  return parseApiResponse<Brand[]>(response, "Не вдалося завантажити бренди");
}

export async function fetchCategories(): Promise<Category[]> {
  const response = await fetch(`${BASE_URL}/categories/`);

  if (!response.ok) {
    throw new Error("Не вдалося завантажити категорії");
  }

  return parseApiResponse<Category[]>(
    response,
    "Не вдалося завантажити категорії",
  );
}

export async function fetchSpecies(): Promise<Species[]> {
  const response = await fetch(`${BASE_URL}/species/`);

  if (!response.ok) {
    throw new Error("Не вдалося завантажити види тварин");
  }

  return parseApiResponse<Species[]>(
    response,
    "Не вдалося завантажити види тварин",
  );
}
