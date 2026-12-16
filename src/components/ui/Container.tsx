import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

/** The page's container: full width and fluid — no max width, only side padding that grows with the screen (the
    `gutter` spacing token in globals.css). Every section, the header and the footer use it. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("w-full px-gutter", className)}>{children}</div>;
}
