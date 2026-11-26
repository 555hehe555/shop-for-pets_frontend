import { fetchCartItems } from "@/features/cart/api";
import { useQuery } from "@tanstack/react-query";

export function useCartItems(isAuthenticated: boolean) {
  const query = useQuery({
    queryKey: ["cart"],
    queryFn: fetchCartItems,
    enabled: isAuthenticated,
  });

  return query;
}
