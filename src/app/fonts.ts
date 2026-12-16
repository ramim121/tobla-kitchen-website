import localFont from "next/font/local";

/**
 * Jost's Latin file — the one font file every visitor needs — goes through next/font, which preloads it from the
 * <head>: the title is drawn in Jost from the first paint, with no swap from a fallback font. It is the very file
 * the @fontsource package ships (the print tools use the same package), just served with a preload.
 *
 * The files only some text needs stay ordinary on-demand @font-face rules: Jost's Latin Extended and Cyrillic
 * (globals.css) and the two Bangla fonts (layout.tsx). `--font-jost-latin` leads the font stacks in globals.css.
 */
export const jostLatin = localFont({
  src: "../../node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-jost-latin",
  // no size-adjusted Arial stand-in: the next families in the stack must stay next in line (Latin Extended, Bangla)
  adjustFontFallback: false,
  // the characters this file covers (from @fontsource-variable/jost/wght.css), so others fall through to those files
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});
