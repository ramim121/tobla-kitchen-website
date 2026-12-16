/* What a page renders in a build with SITE_GATE=on: the "launch or lunch" gate, which downloads the site only after
   unlock. next.config.ts points the "#entry" alias here in place of ./site.tsx; README › Construction gate. */

export { GateEntry as Entry } from "../gate/GateEntry";

export const GATED = true;
