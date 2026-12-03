import { useNavigate } from "react-router-dom";
import { useId, useState, type ReactNode } from "react";
import { Box, Collapse, Typography } from "@mui/material";

import Button from "@/ui/Button/Button";
import { styles } from "./InfoState.styles";
import {
  normalizeApiError,
  type ApiErrorKind,
  type ApiFieldErrors,
} from "@/utils/apiError";

import {
  CatLibrarian,
  CatsWithBox,
  CatLoaf,
  CatLook,
  CatError,
} from "@/data/images";

export type InfoSituation = "notFound" | "emptyCart" | "loading" | "error";

export interface InfoStateDetail {
  label: string;
  value: string;
}

interface InfoStateProps {
  title: string;
  message: string;
  situation: InfoSituation;
  titleComponent?: "h1" | "h2";
  /** Thrown error (ideally `ApiError`); its normalized details go into the collapsible block. */
  error?: unknown;
  /** Extra human readable lines shown next to the error details. */
  details?: string[];
  /** Prebuilt detail rows, useful when there is no `error` object. */
  detailRows?: InfoStateDetail[];
  /** When provided, a "Спробувати ще раз" button is rendered. */
  onRetry?: () => void;
  /** Replaces the default navigation buttons. */
  actions?: ReactNode;
  /** Hides the "На головну" / "До попередньої сторінки" buttons. */
  hideNavigation?: boolean;
}

const situationImages: Record<InfoSituation, string[]> = {
  notFound: [CatLibrarian, CatsWithBox],
  emptyCart: [CatLoaf, CatLook],
  loading: [CatLook],
  error: [CatError],
};

function getRandomImage(situation: keyof typeof situationImages) {
  const images = situationImages[situation];
  const randomIndex = Math.floor(Math.random() * images.length);
  return images[randomIndex];
}

const errorKindLabels: Record<ApiErrorKind, string> = {
  http: "Помилка сервера",
  network: "Мережева помилка",
  parse: "Некоректна відповідь сервера",
  unexpected: "Непередбачена помилка",
};

function formatFieldErrors(fieldErrors: ApiFieldErrors): string {
  return Object.entries(fieldErrors)
    .map(([field, messages]) => `${field}: ${messages.join("; ")}`)
    .join("\n");
}

function buildErrorDetails(error: unknown, message: string): InfoStateDetail[] {
  const apiError = normalizeApiError(error);
  const rows: InfoStateDetail[] = [
    { label: "Тип", value: errorKindLabels[apiError.kind] },
  ];

  if (apiError.status !== undefined) {
    rows.push({ label: "Статус", value: String(apiError.status) });
  }

  if (apiError.code) {
    rows.push({ label: "Код", value: apiError.code });
  }

  if (apiError.detail && apiError.detail !== message) {
    rows.push({ label: "Відповідь сервера", value: apiError.detail });
  }

  if (apiError.hasFieldErrors) {
    rows.push({
      label: "Поля з помилками",
      value: formatFieldErrors(apiError.fieldErrors),
    });
  }

  if (apiError.cause instanceof Error && apiError.cause.message) {
    rows.push({ label: "Технічна причина", value: apiError.cause.message });
  }

  return rows;
}

export default function InfoState({
  title,
  message,
  situation,
  titleComponent = "h2",
  error,
  details,
  detailRows,
  onRetry,
  actions,
  hideNavigation = false,
}: InfoStateProps) {
  const navigate = useNavigate();
  const detailsId = useId();
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [imageSrc] = useState(() => getRandomImage(situation));

  const extraDetails = (details ?? []).filter((item) => item.trim() !== "");
  const errorDetails =
    error === undefined ? [] : buildErrorDetails(error, message);
  const rows = [...errorDetails, ...(detailRows ?? [])];
  const hasDetails = rows.length > 0 || extraDetails.length > 0;

  const secondaryVariant = onRetry ? "secondary" : "primary";

  return (
    <Box sx={styles.container}>
      <Box
        component="img"
        sx={styles.image}
        src={imageSrc}
        alt={`Image for ${situation} situation`}
      />
      <Typography variant="h4" component={titleComponent} sx={styles.title}>
        {title}
      </Typography>
      <Typography variant="body1" sx={styles.message}>
        {message}
      </Typography>

      {hasDetails && (
        <Box sx={styles.details}>
          <Button
            size="sm"
            variant="text"
            aria-expanded={isDetailsOpen}
            aria-controls={detailsId}
            onClick={() => setIsDetailsOpen((isOpen) => !isOpen)}
          >
            {isDetailsOpen ? "Приховати деталі" : "Деталі помилки"}
          </Button>

          <Collapse in={isDetailsOpen} timeout="auto">
            <Box id={detailsId} sx={styles.detailsContent}>
              {extraDetails.length > 0 && (
                <Box component="ul" sx={styles.detailsList}>
                  {extraDetails.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </Box>
              )}

              {rows.length > 0 && (
                <Box component="dl" sx={styles.detailsRows}>
                  {rows.map((row) => (
                    <Box component="div" key={row.label} sx={styles.detailsRow}>
                      <Typography component="dt" sx={styles.detailsLabel}>
                        {row.label}
                      </Typography>
                      <Typography component="dd" sx={styles.detailsValue}>
                        {row.value}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </Collapse>
        </Box>
      )}

      <Box sx={styles.buttons}>
        {actions}
        {onRetry && (
          <Button size="sm" variant="primary" onClick={onRetry}>
            Спробувати ще раз
          </Button>
        )}
        {!hideNavigation && (
          <>
            <Button
              size="sm"
              variant={secondaryVariant}
              onClick={() => navigate("/")}
            >
              На головну
            </Button>
            <Button
              size="sm"
              variant={secondaryVariant}
              onClick={() => window.history.back()}
            >
              До попередньої сторінки
            </Button>
          </>
        )}
      </Box>
    </Box>
  );
}
