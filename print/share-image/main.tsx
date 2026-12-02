import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// the site's own Bangla fonts (src/boot.tsx)
import "@fontsource-variable/anek-bangla/wght.css";
import "@fontsource-variable/noto-sans-bengali/wght.css";
import "./share-card.css";
import { ShareCard } from "./ShareCard";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ShareCard />
  </StrictMode>,
);

// the exporter waits for this: the card laid out, its fonts loaded and the photo decoded
requestAnimationFrame(() =>
  requestAnimationFrame(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined)));
    document.documentElement.dataset.ready = "true";
  }),
);
