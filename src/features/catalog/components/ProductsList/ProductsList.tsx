import { Box, Pagination } from "@mui/material";
import { ProductCard } from "../ProductCard/ProductCard";
import { useSearchParams } from "react-router-dom";
import { useProducts } from "@/queries/catalog/useCatalogQueries";
import { ProductFilters } from "../ProductFilters/ProductFilters";
import InfoState from "@/components/InfoState/InfoState";
import { useState, type ChangeEvent } from "react";
import type { FilterState } from "../../api";
import { styles } from "./ProductsList.styles";

const PAGE_SIZE = 10;

export function ProductsList() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") || undefined;

  const [filters, setFilters] = useState<FilterState>({
    species: searchParams.getAll("species") || [],
    categories: searchParams.getAll("categories") || [],
    brands: searchParams.getAll("brands") || [],
  });

  const rawPage = Number(searchParams.get("page"));
  const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  function handleFilters(newFilters: FilterState) {
    setFilters(newFilters);

    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.delete("species");
    newSearchParams.delete("categories");
    newSearchParams.delete("brands");
    newSearchParams.delete("page");

    if (newFilters.species.length > 0) {
      newSearchParams.append("species", newFilters.species.join(","));
    }
    if (newFilters.categories.length > 0) {
      newSearchParams.append("categories", newFilters.categories.join(","));
    }
    if (newFilters.brands.length > 0) {
      newSearchParams.append("brands", newFilters.brands.join(","));
    }

    setSearchParams(newSearchParams);
  }

  const { data, isLoading, isError, error, refetch } = useProducts({
    search,
    ...filters,
    page,
    page_size: PAGE_SIZE,
  });

  if (isLoading) {
    return (
      <Box sx={styles.container}>
        <InfoState
          title="Завантаження..."
          message="Товари завантажуються"
          situation="loading"
        />
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={styles.container}>
        <InfoState
          title="Помилка завантаження"
          message={error?.message ?? "Не вдалося завантажити товари"}
          situation="error"
          error={error}
          onRetry={() => void refetch()}
        />
      </Box>
    );
  }

  const products = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  function handlePages(_: ChangeEvent<unknown, Element>, value: number) {
    const newSearchParams = new URLSearchParams(searchParams);
    if (value === 1) {
      newSearchParams.delete("page");
    } else {
      newSearchParams.set("page", value.toString());
    }

    setSearchParams(newSearchParams);
  }

  if (products.length === 0) {
    return (
      <Box sx={styles.container}>
        <Box sx={styles.filters}>
          <ProductFilters filters={filters} onChange={handleFilters} />
        </Box>
        <Box sx={styles.content}>
          <InfoState
            title="Товари не знайдено"
            message="Спробуйте змінити пошуковий запит або фільтри"
            situation="notFound"
          />
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={styles.container}>
      <Box sx={styles.filters}>
        <ProductFilters filters={filters} onChange={handleFilters} />
      </Box>
      <Box sx={styles.content}>
        <Box sx={styles.productsContainer}>
          <Box component="ul" sx={styles.grid}>
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </Box>
        </Box>

        {totalPages > 1 && (
          <Pagination
            page={page}
            count={totalPages}
            onChange={handlePages}
            color="primary"
            sx={styles.pagination}
          />
        )}
      </Box>
    </Box>
  );
}
