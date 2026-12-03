import Button from "@/ui/Button/Button";
import { useProductById } from "@/queries/catalog/useCatalogQueries";
import { styles } from "./ProductDetails.styles";
import { Box, IconButton, Slide, Typography } from "@mui/material";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useState } from "react";
import { ProductPrice } from "../ProductPrice/ProductPrice";
import { FavouriteButton } from "@/features/favourite/components/FavouriteButton/FavouriteButton";
import type { Cart } from "@/types/api";
import InfoState from "@/components/InfoState/InfoState";

interface ProductDetailsProps {
  id: number;
  onAddToCartItem: (id: number) => Promise<Cart>;
}

export function ProductDetails({ id, onAddToCartItem }: ProductDetailsProps) {
  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useProductById(id);

  const [activeStep, setActiveStep] = useState(0);
  const [slideDirection, setSlideDirection] = useState<"left" | "right">(
    "right",
  );

  if (isError) {
    return (
      <Box sx={styles.container}>
        <InfoState
          title="Помилка завантаження товару"
          message="Не вдалося завантажити товар. Спробуйте пізніше."
          situation="error"
          titleComponent="h1"
          error={error}
          onRetry={() => void refetch()}
        />
      </Box>
    );
  }

  if (isLoading || !product) {
    return (
      <Box sx={styles.container}>
        <Typography component="h1" variant="h2">
          Деталі товару
        </Typography>
        <p>Завантаження...</p>
      </Box>
    );
  }

  const productImages = product.images;

  function handleNext() {
    setSlideDirection("right");
    setActiveStep((prevActiveStep) =>
      (prevActiveStep + 1) % productImages.length,
    );
  }

  function handlePrevious() {
    setSlideDirection("left");
    setActiveStep((prevActiveStep) =>
      (prevActiveStep - 1 + productImages.length) % productImages.length,
    );
  }

  return (
    <Box sx={styles.container}>
      <Box className="product">
        <Box className="gallery">
          <Box className="sliderWrapper">
            {product.images.length > 0 &&
              product.images.map((image, index) => (
                <Slide
                  key={index}
                  timeout={300}
                  in={index === activeStep}
                  direction={slideDirection}
                  mountOnEnter
                  unmountOnExit
                >
                  <Box
                    component="img"
                    className="image"
                    src={image.image}
                    alt={image?.alt}
                  />
                </Slide>
              ))}
          </Box>

          {product.images.length > 1 && (
            <>
              <IconButton
                className="navButton navButtonPrev"
                onClick={handlePrevious}
              >
                <CaretLeft size={24} />
              </IconButton>
              <IconButton
                className="navButton navButtonNext"
                onClick={handleNext}
              >
                <CaretRight size={24} />
              </IconButton>
              <Box className="dots">
                {product.images.map((_, index) => (
                  <Box
                    key={index}
                    className={`dot ${activeStep === index ? "active" : ""}`}
                  />
                ))}
              </Box>
            </>
          )}
        </Box>

        <Box className="info">
          <Typography className="title" variant="h2" component="h1">
            {product.title}
          </Typography>

          <ProductPrice
            className="priceBlock"
            price={Number(product.price)}
            discount={Number(product.discount)}
          />

          <Typography
            className={
              "stock " + (product.is_available ? "available" : "notAvailable")
            }
            variant="body1"
          >
            {product.is_available ? "В наявності" : "Немає в наявності"}
          </Typography>

          <Box className="actions">
            <Button
              size="lg"
              onClick={() => onAddToCartItem(id)}
              disabled={!product.is_available}
            >
              {product.is_available
                ? "Додати у кошик"
                : "Підходьте, коли з'явиться"}
            </Button>

            <FavouriteButton productId={id} />
          </Box>
        </Box>
      </Box>

      <Box component="section" className="description">
        <Typography className="descriptionTitle" variant="h3">
          Опис товару
        </Typography>

        <Typography className="descriptionText" variant="body1">
          {product.description ||
            "На жаль, опис цього товару відсутній. Будь ласка, зверніться до продавця для отримання додаткової інформації."}
        </Typography>
      </Box>
    </Box>
  );
}
