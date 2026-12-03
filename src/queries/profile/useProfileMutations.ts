import { createPet, deletePet, updatePet } from "@/features/profile/api/petApi";
import type { PatchedPetRequest, PetRequest } from "@/types/api";
import { getApiErrorMessage } from "@/utils/apiError";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export function useCreatePet() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ inData }: { inData: PetRequest }) => createPet(inData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Тварину додано");
    },
    onError: (error: Error) => {
      toast.error(getApiErrorMessage(error, "Не вдалося додати тварину"));
    },
  });

  return mutation;
}

export function useUpdatePet() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, inData }: { id: number; inData: PatchedPetRequest }) =>
      updatePet(id, inData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Дані тварини оновлено");
    },
    onError: (error: Error) => {
      toast.error(getApiErrorMessage(error, "Не вдалося оновити дані тварини"));
    },
  });

  return mutation;
}

export function useDeletePet() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id }: { id: number }) => deletePet(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Тварину видалено");
    },
    onError: (error: Error) => {
      toast.error(getApiErrorMessage(error, "Не вдалося видалити тварину"));
    },
  });

  return mutation;
}
