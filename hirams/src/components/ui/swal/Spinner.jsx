import React from "react";
import ReactDOM from "react-dom/client";
import Swal from "sweetalert2";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import Loader from "../loader/Loader";
import getThemeColors from "../../../utils/style/getThemeColors";
import { isDarkMode } from "./Swal";

// Build the spinner's theme from a plain mode-based MUI theme so
// Loader picks up sensible light/dark defaults without depending on
// the app's full design-token setup.
const spinnerTheme = (dark) =>
  createTheme({ palette: { mode: dark ? "dark" : "light" } });

const mountSpinner = (message) => {
  const el = document.getElementById("swal-spinner-root");
  if (!el) return null;
  const dark = isDarkMode();
  const root = ReactDOM.createRoot(el);
  root.render(
    <ThemeProvider theme={spinnerTheme(dark)}>
      <Loader
        variant="show-spinner"
        loadingMessage={message}
        messageCycle={false}
      />
    </ThemeProvider>,
  );
  return root;
};

const spinnerConfig = (onOpen, onClose) => {
  const dark = isDarkMode();
  const colors = getThemeColors(dark);
  return {
    title: "",
    html: `<div id="swal-spinner-root" style="display:flex;justify-content:center;align-items:center;padding:10px;"></div>`,
    showConfirmButton: false,
    allowOutsideClick: false,
    // Themes the popup shell itself — Swal doesn't know about MUI/dark
    // mode at all, so without this it stays white regardless of the app.
    background: colors.swal.popupBg,
    color: colors.gray.textPrimary,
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
