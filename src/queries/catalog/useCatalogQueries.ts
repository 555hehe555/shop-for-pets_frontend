import { fetchProducts } from "@/features/catalog/api";
import {
  fetchBrands,
  fetchCategories,
  fetchProductById,
  fetchSpecies,
  type ProductFiltersParams,
} from "@/features/catalog/api/catalogApi";
import { useQuery } from "@tanstack/react-query";

const FILTERS_STALE_TIME = 1000 * 60 * 60; // 1 hour

export function useProducts(params: ProductFiltersParams = {}) {
  const query = useQuery({
    queryKey: ["products", params],
    queryFn: () => fetchProducts(params),
  });

  return query;
}

export function useProductById(id: number) {
  const query = useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProductById(id),
    enabled: Number.isInteger(id) && id > 0,
  });

  return query;
}

export function useBrands() {
  const query = useQuery({
    queryKey: ["brands"],
    queryFn: () => fetchBrands(),
    staleTime: FILTERS_STALE_TIME,
  });

  return query;
}

export function useSpecies() {
  const query = useQuery({
    queryKey: ["species"],
    queryFn: () => fetchSpecies(),
    staleTime: FILTERS_STALE_TIME,
  });

  return query;
}

export function useCategories() {
  const query = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchCategories(),
    staleTime: FILTERS_STALE_TIME,
  });

  return query;
}
