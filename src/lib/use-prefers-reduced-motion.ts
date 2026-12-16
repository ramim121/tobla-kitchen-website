import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Does the visitor prefer reduced motion? For components whose markup depends on the answer (the ingredient
 * slider leaves out its pause button): the server cannot know, so the first render in the browser repeats the
 * server's "no", and React corrects it at once when the real answer differs. (motion's own useReducedMotion answers
 * straight away, which is fine wherever the markup stays the same.)
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
