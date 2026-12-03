import type { SxProps, Theme } from "@mui/material";
import { radii } from "@/styles/radii";

const fadeMask = {
  maskImage: `linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent), linear-gradient(to bottom, transparent, black 20px, black calc(100% - 20px), transparent)`,
  maskComposite: "intersect",
  WebkitMaskImage: `linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent), linear-gradient(to bottom, transparent, black 20px, black calc(100% - 20px), transparent)`,
  WebkitMaskComposite: "source-in",
};

export const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    minHeight: "calc(100vh - 80px)",
    padding: "40px 20px",
  } as SxProps<Theme>,
  image: {
    width: 300,
    ...fadeMask,
  } as SxProps<Theme>,
  title: {
    marginTop: "20px",
    fontSize: "32px",
    fontWeight: "bold",
  } as SxProps<Theme>,
  message: {
    fontSize: "20px",
    marginTop: "20px",
    maxWidth: "500px",
    width: "100%",
    "& .bold": {
      fontWeight: "bold",
    },
  } as SxProps<Theme>,
  buttons: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "20px",
    marginTop: "20px",
    "& button": {
      width: "200px",
    },
  } as SxProps<Theme>,

  details: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "12px",
    width: "100%",
    maxWidth: "600px",
    marginTop: "12px",
  } as SxProps<Theme>,

  detailsContent: {
    width: "100%",
    marginTop: "12px",
    padding: "16px",
    borderRadius: radii.md,
    border: "1px solid",
    borderColor: "divider",
    backgroundColor: "action.hover",
    textAlign: "left",
    fontSize: "14px",
  } as SxProps<Theme>,

  detailsList: {
    margin: 0,
    paddingLeft: "20px",
    "& li + li": {
      marginTop: "6px",
    },
  } as SxProps<Theme>,

  detailsRows: {
    margin: 0,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  } as SxProps<Theme>,

  detailsRow: {
    display: "grid",
    gridTemplateColumns: "minmax(110px, max-content) 1fr",
    gap: "12px",
  } as SxProps<Theme>,

  detailsLabel: {
    fontSize: "14px",
    fontWeight: "bold",
  } as SxProps<Theme>,

  detailsValue: {
    margin: 0,
    fontSize: "14px",
    whiteSpace: "pre-line",
    wordBreak: "break-word",
  } as SxProps<Theme>,
};
