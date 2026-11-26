import {
  fetchFavouriteItems,
  getFavouriteProductsById,
} from "@/features/favourite/api/favouriteApi";
import { useQuery } from "@tanstack/react-query";

export function useFavouriteItems(isAuthenticated: boolean) {
  const query = useQuery({
    queryKey: ["favourites"],
    queryFn: fetchFavouriteItems,
    enabled: isAuthenticated,
  });

  return query;
}

export function useFavouriteItemsById(id: number, enable: boolean) {
  const query = useQuery({
    queryKey: ["favourites", id],
    queryFn: () => getFavouriteProductsById(id),
    enabled: enable,
  });

  return query;
}
