import React from "react";
import ReactDOM from "react-dom/client";
import Swal from "sweetalert2";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { Box, Typography } from "@mui/material";
import Loader from "../loader/Loader";
import getThemeColors from "../../../utils/style/getThemeColors";
import { isDarkMode } from "./Toast";

// Build the spinner's theme from a plain mode-based MUI theme so
// Loader picks up sensible light/dark defaults without depending on
// the app's full design-token setup.
const spinnerTheme = (dark) =>
  createTheme({ palette: { mode: dark ? "dark" : "light" } });

const mountSpinner = (titleText) => {
  const el = document.getElementById("swal-spinner-root");
  if (!el) return null;
  const dark = isDarkMode();
  const root = ReactDOM.createRoot(el);
  root.render(
    <ThemeProvider theme={spinnerTheme(dark)}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          width: "100%",
        }}
      >
        <Box
          sx={{
            mr: "18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            zoom: 1.2,
          }}
        >
          <Loader variant="show-spinner" scale={0.33} message={false} />
        </Box>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            minWidth: 0,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.875rem",
              fontWeight: 500,
              color: "inherit",
              lineHeight: 1.2,
            }}
          >
            {titleText}
          </Typography>
        </Box>
      </Box>
    </ThemeProvider>,
  );
  return root;
};

const BOTTOM_OFFSET = "64px";
const STYLE_ID = "swal-toast-spinner-styles";

const TOAST_SPINNER_CSS = `
  .swal2-container.swal-toast-spinner-container {
    top: 56px !important;
    bottom: auto !important;
    right: 4px !important;
    align-items: flex-start !important;
    justify-content: flex-end !important;
  }
  .swal2-popup.swal-toast-spinner-popup {
    min-width: min(280px, calc(100vw - 24px));
    max-width: min(420px, calc(100vw - 24px));
    padding: 10px 14px 14px 12px;
    border-radius: 10px;
    border: 1px solid #cbd5e1 !important;
    border-left-width: 4px !important;
    box-shadow: none !important;
  }
  .swal2-popup.swal-toast-spinner-popup .swal2-html-container {
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    display: flex !important;
    align-items: center !important;
  }
`;

const ensureStyles = () => {
  if (typeof document === "undefined") return;

  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }

  if (style.textContent !== TOAST_SPINNER_CSS) style.textContent = TOAST_SPINNER_CSS;
};

const spinnerConfig = (onOpen, onClose) => {
  const dark = isDarkMode();
  const colors = getThemeColors(dark);
  ensureStyles();
  return {
    title: "",
    html: `<div id="swal-spinner-root" style="display:flex;align-items:center;width:100%;height:100%;"></div>`,
    showConfirmButton: false,
    toast: true,
    position: "top-end",
    background: colors.swal.popupBg,
    color: colors.gray.textPrimary,
    customClass: {
      container: "swal-toast-spinner-container",
      popup: "swal-toast-spinner-popup",
    },
    didOpen: onOpen,
    ...(onClose ? { willClose: onClose } : {}),
  };
};

export const showSpinner = async (text = "Loading...", minDelay = 500) => {
  Swal.fire(spinnerConfig(() => mountSpinner(text)));
  await new Promise((resolve) => setTimeout(resolve, minDelay));
};

export const withSpinner = async (entity = "Data", task) => {
  let root = null;
  Swal.fire(
    spinnerConfig(
      () => {
        root = mountSpinner(`Processing ${entity}...`);
      },
      () => {
        root?.unmount();
      },
    ),
  );
  try {
    const result = await task();
    Swal.close();
    return result;
  } catch (err) {
    Swal.close();
    throw err;
  }
};
