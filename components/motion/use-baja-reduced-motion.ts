"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

const query = "(prefers-reduced-motion: reduce)";
const serverPreference = () => null;
const readPreference = () => window.matchMedia(query).matches;
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
};

/** Motion 11 reads the initial preference; also react to changes during a visit. */
export function useBajaReducedMotion() {
  // Initialize Motion's shared preference cache, while preserving the same
  // null snapshot on the server and the first hydration render.
  useReducedMotion();

  return useSyncExternalStore(subscribe, readPreference, serverPreference);
}
