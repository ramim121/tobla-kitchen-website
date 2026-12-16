/* What a page renders in a normal build: the site itself. A gated build swaps this file for ./gate.tsx
   (the "#entry" alias in next.config.ts), so the two must export the same names. */

export { Site as Entry } from "../components/site/Site";

/** true only in a build with SITE_GATE=on */
export const GATED = false;
