"use client";

import { useLayoutEffect } from "react";

/**
 * Applies the stored theme once React is in charge. The script in the page head does the same earlier, but it
 * does not run again when React rebuilds the whole page in the browser, as it does after a 404.
 */
export function StoredTheme() {
  useLayoutEffect(() => {
    try {
      const theme = localStorage.getItem("nc-theme");
      if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
    } catch {
      // Storage can be blocked. The page stays dark then.
    }
  }, []);
  return null;
}
