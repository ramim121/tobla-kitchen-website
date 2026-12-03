import type { SVGProps } from "react";

/**
 * The Instagram camera: a rounded square, the lens and the flash dot, drawn with a 2-unit stroke on lucide's 24 grid
 * so it sits with lucide's icons and the filled Facebook and LinkedIn marks (lucide has no brand icons).
 */
export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" {...props}>
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5.25" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}
