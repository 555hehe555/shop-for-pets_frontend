import {
  addFavouriteItem,
  removeFavouriteItem,
} from "@/features/favourite/api/favouriteApi";
import { getApiErrorMessage } from "@/utils/apiError";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export function useToggleFavourite(isFavourite: boolean) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (product: number) =>
      isFavourite ? removeFavouriteItem(product) : addFavouriteItem(product),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favourites"] });
    },
    onError: (error: Error) => {
      if (isFavourite) {
        toast.error(
          getApiErrorMessage(error, "Не вдалося видалити товар з обраного"),
        );
      } else {
        toast.error(
          getApiErrorMessage(error, "Не вдалося додати товар до обраного"),
        );
      }
    },
  });

  return mutation;
}
