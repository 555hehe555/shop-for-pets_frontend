import { useCart } from "@/features/cart";
import { useState } from "react";
import { Box, Typography } from "@mui/material";

import Button from "@/ui/Button/Button";
import { Trash } from "@phosphor-icons/react";
import InfoState from "@/components/InfoState/InfoState";
import ConfirmDialog from "@/ui/ConfirmDialog/ConfirmDialog";
import toast from "react-hot-toast";
import { mainImgResolver } from "@/utils/mainImgResolver";
import { styles } from "./CartOverview.styles";
import { useNavigate } from "react-router-dom";

export function CartOverview() {
  const {
    cartItems,
    error,
    loading,
    refetch,
    changeCartItemQuantity,
    deleteCartItem,
  } = useCart();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [idToDelete, setIdToDelete] = useState<number | null>(null);

  const navigate = useNavigate();

  function handleCancel() {
    setIsDialogOpen(false);
    setIdToDelete(null);
  }

  async function handleDeleteItem() {
    if (idToDelete === null) {
      return;
    }

    try {
      await deleteCartItem(idToDelete);
      // тоститься у mutation onSuccess (подвійний toast уникається)
    } catch {
      // error toast handled by mutation onError
    } finally {
      setIsDialogOpen(false);
      setIdToDelete(null);
    }
  }

  if (loading) {
    return (
      <Box sx={styles.loadingContainer}>
        <Typography sx={styles.loadingText}>
          тут буде колись крутитися нормальний спінер, але наші коти ще не
          навчилися його робити, тому вони просто сплять і чекають поки ви
          підете, щоб вони могли спокійно спати далі
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <InfoState
        title="Помилочка..."
        message="Вибачте, але щось пішло не так, наші коти намагаються виправити ситуацію, але це може зайняти трохи часу, бо вони милинько сплять, тому трохи почекайте"
        situation="error"
        error={error}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <>
      <Box sx={styles.cartContainer}>
        {cartItems.length > 0 ? (
          cartItems.map((cartItem) => {
            const mainImg = mainImgResolver(cartItem.product_data.images);
            return (
              <Box key={cartItem.product} sx={styles.cartItem}>
                <Box
                  sx={styles.cartItemLeft}
                  onClick={() => navigate(`/product/${cartItem.product}`)}
                >
                  <Box
                    component="img"
                    sx={styles.cartItemImage}
                    src={mainImg?.image || ""}
                    alt={mainImg?.alt || "немає опису картинки"}
                  />
                  <Typography
                    variant="h6"
                    component="h3"
                    sx={styles.cartitemName}
                  >
                    {cartItem.product_data.title}
                  </Typography>
                </Box>

                <Box sx={styles.cartItemRight}>
                  <Box sx={styles.cartItemQuantity}>
                    <Typography sx={styles.cartItemPrice}>
                      {(
                        (Number(cartItem.product_data.price) -
                          (Number(cartItem.product_data.discount) || 0)) *
                        (cartItem.quantity || 1)
                      ).toFixed(2)}
                      ₴
                    </Typography>
                    <Box sx={styles.cartItemQuantityControls}>
                      <Button
                        size="xs"
                        onClick={() => {
                          const newQty = (cartItem?.quantity || 1) - 1;
                          if (newQty >= 1) {
                            changeCartItemQuantity({
                              product: cartItem?.product,
                              quantity: newQty,
                            });
                          }
                        }}
                      >
                        -
                      </Button>
                      <Typography
                        component="span"
                        sx={styles.cartItemQuantityValue}
                      >
                        {cartItem?.quantity || 0}
                      </Typography>
                      <Button
                        size="xs"
                        onClick={() =>
                          changeCartItemQuantity({
                            product: cartItem?.product,
                            quantity: (cartItem?.quantity || 0) + 1,
                          })
                        }
                      >
                        +
                      </Button>
                    </Box>
                  </Box>

                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setIsDialogOpen(true);
                      setIdToDelete(cartItem.product);
                    }}
                  >
                    <Trash size={18} />
                  </Button>
                </Box>
              </Box>
            );
          })
        ) : (
          <InfoState
            title="Ваш кошик порожній"
            message="Тут ще нічого немає. Оберіть товари в каталозі, щоб розпочати покупки."
            situation="emptyCart"
          />
        )}

        {cartItems.length > 0 && (
          <Box sx={styles.cartSummary}>
            <Typography variant="h5" component="h2">
              Сумарна вартість:{" "}
              {cartItems
                .reduce(
                  (total, item) =>
                    total +
                    (Number(item.product_data.price) -
                      (Number(item.product_data.discount) || 0)) *
                      (item?.quantity || 1),
                  0,
                )
                .toFixed(2)}
              ₴
            </Typography>

            <Button
              variant="primary"
              size="md"
              onClick={() => {
                toast("Оформлення замовлення ще не реалізовано");
              }}
            >
              Оформити замовлення
            </Button>
          </Box>
        )}
      </Box>

      <ConfirmDialog
        question="Ви дійсно хочете видалити цей товар з корзини?"
        cancelText="Скасувати"
        confirmText="Видалити"
        isDialogOpen={isDialogOpen}
        onCancel={handleCancel}
        onConfirm={handleDeleteItem}
      />
    </>
  );
}
