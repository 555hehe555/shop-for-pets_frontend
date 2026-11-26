import type { Product } from "@/types/api";
import {
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Divider,
  Typography,
} from "@mui/material";

import { styles } from "./ProductCard.styles";

import { Link as RouterLink } from "react-router-dom";
import { mainImgResolver } from "@/utils/mainImgResolver";
import { ProductPrice } from "../ProductPrice/ProductPrice";

interface ProductProps {
  product: Product | undefined;
}

export function ProductCard({ product }: ProductProps) {
  if (!product) {
    return null;
  }

  const { id, title, price, discount, images } = product;

  const mainImg = mainImgResolver(images);

  return (
    <Card sx={styles.cardContainer}>
      <CardActionArea component={RouterLink} to={`/product/${id}`}>
        <CardMedia
          className="cardMedia"
          component="img"
          image={mainImg?.image}
          title={mainImg?.alt}
          alt={mainImg?.alt}
        />

        <CardContent className="cardInfo">
          <Typography className="cardTitle" component="h3">
            {title}
          </Typography>

          <ProductPrice price={Number(price)} discount={Number(discount)} />
          <>
            {Number(discount) > 0 && (
              <>
                <Divider />
                <Typography className="discount" component="p">
                  Знижка: – {discount}₴
                </Typography>
              </>
            )}
          </>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
