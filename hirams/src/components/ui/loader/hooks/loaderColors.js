import { useMemo } from "react";
import { useTheme } from "@mui/material/styles";
import getThemeColors from "../../../../utils/style/getThemeColors";

/**
 * Shared loader palette — the same violet / cyan pair DotSpinner uses for
 * its balls, so every spinner in this folder stays in sync with the app theme.
 */
export const useLoaderColors = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = useMemo(() => getThemeColors(isDark), [isDark]);

  return { color1: base.violet.text, color2: base.cyan.text, base };
};
