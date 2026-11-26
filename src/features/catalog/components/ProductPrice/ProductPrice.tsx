import { Box, Typography } from "@mui/material";

interface ProductPriceProps {
  price: number;
  discount?: number;
  className?: string;
}

export function ProductPrice({
  price,
  discount,
  className,
}: ProductPriceProps) {
  const effectiveDiscount: number = discount && Number.isFinite(discount)
    ? discount
    : 0;

  return (
    <Box className={className}>
      {effectiveDiscount > 0 ? (
        <>
          <Typography className="currentPrice" component="span">
            {(price - effectiveDiscount).toFixed(2)}₴
          </Typography>

          <Typography className="oldPrice" component="span">
            {price.toFixed(2)}₴
          </Typography>
        </>
      ) : (
        <>
          <Typography className="currentPrice" component="span">
            {price.toFixed(2)}₴
          </Typography>
        </>
      )}
    </Box>
  );
}
