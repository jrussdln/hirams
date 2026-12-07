/**
 * One place to choose the spinner used in each part of the app.
 *
 * Edit this object to change a spinner globally — e.g. set `spinner` to
 * "cubes" | "search" | "ripple" | "material" | "cube3d" | "wifi" | "dot" | "box", or adjust `scale` / `message`.
 * Any prop passed to <Loader /> overrides the preset for that instance.
 */
export const LOADER_PRESETS = {
  default: { spinner: "dot", scale: 0.55 },
  sidebar: { spinner: "ripple", scale: 0.28 },
  modal: { spinner: "cubes", scale: 0.65, message: true },
  page: { spinner: "cubes", scale:  0.65, message: true },
  // Spinner mounted inside SweetAlert dialogs (withSpinner / showSwal).
  "show-spinner": { spinner: "ripple", scale: 0.65, message: true },
};
