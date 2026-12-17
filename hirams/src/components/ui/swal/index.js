// SweetAlert helpers: messages/popups (Swal), lower-right toast (Toast) and
// the spinner overlay (Spinner).
//
// Swal.jsx and Toast.jsx expose the SAME `showSwal` API, so to turn every
// existing showSwal() call into a horizontal lower-right toast, just swap
// the source on the next line from "./Swal" to "./Toast" — no call sites
// need to change.
// export { showSwal } from "./Swal";
export { showSwal } from "./Toast";
export { showToast } from "./Toast";
export { showSpinner, withSpinner } from "./ToastSpinner";
