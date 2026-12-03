import { createContext, useContext, type ReactNode } from "react";
import type { Cart, CartRequest } from "@/types/api";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useCartItems } from "@/queries/cart/useCartQueries";
import {
  useAddToCart,
  useChangeCartItemQuantity,
  useRemoveCartItem,
} from "@/queries/cart/useCartMutations";

interface CartContextType {
  cartItems: Array<Cart>;
  /** Original query error (usually `ApiError`), null when the request succeeded. */
  error: unknown;
  loading: boolean;
  itemsCount: number;
  refetch: () => void;

  addToCartItem: (id: number) => Promise<Cart>;
  changeCartItemQuantity: ({ product, quantity }: CartRequest) => Promise<Cart>;
  deleteCartItem: (id: number) => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export default function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  const {
    data: cartItems = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useCartItems(isAuthenticated);

  const { mutateAsync: addToCartItem } = useAddToCart();
  const { mutateAsync: changeCartItemQuantity } = useChangeCartItemQuantity();
  const { mutateAsync: deleteCartItem } = useRemoveCartItem();

  const error = queryError ?? null;

  const itemsCount = cartItems.reduce(
    (sum, item) => sum + (item.quantity ?? 1),
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        error,
        loading,
        itemsCount,
        refetch,
        addToCartItem,
        changeCartItemQuantity,
        deleteCartItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);

  if (context === undefined) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
