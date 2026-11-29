import type { SVGProps } from "react";

/**
 * The Facebook "f", filled, on lucide's 24 grid so it lines up with lucide's icons (lucide has no brand icons).
 * Used on the site (contact card, footer) and on the brochure's back. Takes any SVG prop; a `strokeWidth` (the
 * brochure passes one to every icon) has no effect on a fill.
 */
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.4 22v-9.2h3.05l.46-3.55H13.4V6.98c0-1.03.29-1.73 1.76-1.73H17V2.07a24 24 0 0 0-2.67-.14c-2.65 0-4.46 1.62-4.46 4.59v2.73H6.88v3.55h2.99V22z" />
    </svg>
  );
}
