import Main from "@/components/layout/Main/Main";
import { useCart } from "@/features/cart";
import { ProductDetails } from "@/features/catalog/components/ProductDetails/ProductDetails";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useProductById } from "@/queries/catalog/useCatalogQueries";

import { useParams } from "react-router-dom";
import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";
import { isApiError } from "@/utils/apiError";

export default function ProductDetailsPage() {
  const { addToCartItem } = useCart();

  const { id } = useParams<{ id: string }>();
  const productId = id && /^\d+$/.test(id) ? Number(id) : NaN;
  const isValidProductId = Number.isInteger(productId) && productId > 0;

  const { data: product, error } = useProductById(productId);

  useDocumentTitle(product?.title ?? "Деталі товару");

  const isNotFound = isApiError(error) && error.isStatus(404);

  if (!isValidProductId || isNotFound) {
    return <NotFoundPage />;
  }

  return (
    <Main>
      <ProductDetails
        key={productId}
        id={productId}
        onAddToCartItem={addToCartItem}
      />
    </Main>
  );
}
