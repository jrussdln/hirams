import Swal from "sweetalert2";
import { SwalMessages } from "../../../constants/swal/messages";
import getThemeColors from "../../../utils/style/getThemeColors";

// Drop-in toast version of Swal.jsx (same message keys, variables and theming).
// To use it everywhere, point the showSwal export in ./index.js to "./Toast".
// Keep the shared helpers in sync with Swal.jsx.

export const THEME_STORAGE_KEY = "app-theme-mode";

// Distance from the bottom of the screen. Increase to move the toast higher.
const BOTTOM_OFFSET = "64px";

// How long the toast stays on screen, in milliseconds.
const DURATION = 1000;

const STYLE_ID = "swal-toast-styles";

const ACCENTS = {
  success: "#16a34a",
  info: "#2563eb",
  warning: "#d97706",
  error: "#dc2626",
  question: "#7c3aed",
};

const ACTIONS = {
  add: "added",
  adding: "added",
  save: "saved",
  saving: "saved",
  apply: "applied",
  applying: "applied",
  update: "updated",
  updating: "updated",
  delete: "deleted",
  deleting: "deleted",
  process: "processed",
  processing: "processed",
  verify: "verified",
  verifying: "verified",
  finalize: "finalized",
  finalizing: "finalized",
  revert: "reverted",
  reverting: "reverted",
  assign: "assigned",
  assigning: "assigned",
  reassign: "reassigned",
  reassigning: "reassigned",
  register: "registered",
  registering: "registered",
  export: "exported",
  exporting: "exported",
};

// Longest first, so "reassign" is matched before "assign".
const ACTION_KEYS = Object.keys(ACTIONS).sort((a, b) => b.length - a.length);

// Modal-only options that SweetAlert2 warns about when used on a toast.
const MODAL_ONLY_OPTIONS = [
  "allowOutsideClick",
  "allowEnterKey",
  "backdrop",
  "heightAuto",
  "returnFocus",
];

const TOAST_CSS = `
  .swal2-container.swal-toast-container {
    top: 56px !important;
    bottom: auto !important;
    right: 4px !important;
    align-items: flex-start !important;
    justify-content: flex-end !important;
  }
  .swal2-popup.swal-toast-popup {
    min-width: min(280px, calc(100vw - 24px));
    max-width: min(420px, calc(100vw - 24px));
    padding: 10px 14px 14px 12px;
    border-radius: 10px;
    border: 1px solid #cbd5e1 !important;
    border-left-width: 4px !important;
    box-shadow: none !important;
  }
  /* Resize with zoom only: changing width, height or font-size breaks the check. */
  .swal2-popup.swal-toast-popup .swal2-icon {
    margin: 0 10px 0 0;
    zoom: 1.2;
  }
  .swal2-popup.swal-toast-popup h2.swal2-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.2;
  }
  .swal2-popup.swal-toast-popup .swal2-html-container {
    margin: 2px 0 0;
    font-size: 0.75rem;
    line-height: 1.2;
  }
  /* Own countdown bar. The duration matches the Swal timer. */
  .swal2-popup.swal-toast-popup::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 4px;
    border-radius: 0 0 6px 6px;
    background: #cbd5e1;
    transform-origin: left;
    animation: swal-toast-countdown ${DURATION}ms linear forwards;
  }
  .swal2-popup.swal-toast-popup:hover::after {
    animation-play-state: paused;
  }
  @keyframes swal-toast-countdown {
    from { transform: scaleX(1); }
    to { transform: scaleX(0); }
  }
`;

const replaceVariables = (template, variables) =>
  String(template).replace(/{(\w+)}/g, (match, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : match,
  );

const resolveAction = (messageKey, rawAction) => {
  if (rawAction) {
    return ACTIONS[String(rawAction).toLowerCase()] ?? rawAction;
  }

  const key = String(messageKey).toLowerCase();
  const match = ACTION_KEYS.find((action) => key.includes(action));
  return match ? ACTIONS[match] : "completed";
};

export const isDarkMode = () => {
  if (typeof window === "undefined") return false;

  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {
    // Storage is blocked: fall back to the OS preference.
  }

  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
};

// Swal renders outside React, so the styles are injected manually.
const ensureStyles = () => {
  if (typeof document === "undefined") return;

  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }

  // Refreshes the CSS after hot reload too.
  if (style.textContent !== TOAST_CSS) style.textContent = TOAST_CSS;
};

const accentOf = (popup) => {
  const icon = popup.querySelector(".swal2-icon");
  const kind = Object.keys(ACCENTS).find((name) =>
    icon?.classList.contains(`swal2-${name}`),
  );
  return ACCENTS[kind] ?? ACCENTS.info;
};

/** showSwal(messageKey, customOptions = {}, variables = {}) */
export const showSwal = (messageKey, customOptions = {}, variables = {}) => {
  const config =
    typeof messageKey === "string"
      ? SwalMessages[messageKey.toUpperCase()]
      : messageKey;

  const {
    title = "",
    text = "",
    didOpen,
    customClass,
    ...options
  } = { ...config, ...customOptions };

  MODAL_ONLY_OPTIONS.forEach((name) => delete options[name]);

  const values = {
    ...variables,
    action: resolveAction(messageKey, variables.action),
  };
  const colors = getThemeColors(isDarkMode());

  ensureStyles();

  return Swal.fire({
    background: colors.swal.popupBg,
    color: colors.gray.textPrimary,
    ...options,
    title: replaceVariables(title, values),
    text: replaceVariables(text, values),
    toast: true,
    position: "top-end",
    timer: DURATION,
    timerProgressBar: false,
    showConfirmButton: customOptions.showConfirmButton ?? false,
    showCancelButton: customOptions.showCancelButton ?? false,
    showDenyButton: customOptions.showDenyButton ?? false,
    customClass: {
      container: "swal-toast-container",
      popup: "swal-toast-popup",
      ...customClass,
    },
    didOpen: (popup) => {
      popup.style.setProperty("--swal-toast-accent", accentOf(popup));
      popup.addEventListener("mouseenter", Swal.stopTimer);
      popup.addEventListener("mouseleave", Swal.resumeTimer);
      didOpen?.(popup);
    },
  });
};

export const showToast = showSwal;

export default showSwal;