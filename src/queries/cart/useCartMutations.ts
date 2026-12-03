import { addCartItem } from "@/features/cart/api";
import {
  changeCartItemQuantity,
  removeCartItem,
} from "@/features/cart/api/cartApi";
import type { CartRequest } from "@/types/api";
import { getApiErrorMessage } from "@/utils/apiError";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export function useAddToCart() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: number) => addCartItem(id),
    onSuccess: () => {
      toast.success("Товар успішно додано до кошика");

      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error: Error) => {
      toast.error(getApiErrorMessage(error, "Не вдалося додати товар у кошик"));
    },
  });

  return mutation;
}

export function useChangeCartItemQuantity() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ product, quantity }: CartRequest) =>
      changeCartItemQuantity(product, quantity),
    onSuccess: () => {
      toast.success("Кількість оновлено");
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error: Error) => {
      toast.error(
        getApiErrorMessage(error, "Не вдалося змінити кількість товару"),
      );
    },
  });

  return mutation;
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (product: number) => removeCartItem(product),
    onSuccess: () => {
      toast.success("успішно забрано з корзини");
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error: Error) => {
      toast.error(
        getApiErrorMessage(error, "Не вдалося видалити товар з кошика"),
      );
    },
  });

  return mutation;
}
