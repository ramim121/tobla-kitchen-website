import { LogoMark, LogoWordmark } from "../../src/components/brand/Logo";
import { PLATES } from "../../src/content/images";
import { CONTACT } from "../../src/content/site";

/**
 * The share card (public/og-image.jpg), in English like the site: the logo, the page title (site.meta.title.en) on two lines, the promise and the
 * phone number on the left; on the right the hero's plate photo (PLATES.hero), shown plain like on the site, with
 * no orange disc or rings behind it. A new hero photo or phone number shows up here at the next `npm run share-image`.
 */
export function ShareCard() {
  return (
    <main className="card">
      <div className="copy">
        <div className="logo">
          <LogoMark className="mark" title="Tobla Kitchen" />
          <LogoWordmark className="wordmark" />
        </div>
        <h1>
          <span className="lead-in">Office food,</span>
          <span className="accent">
            as safe as home.
            <BrushUnderline />
          </span>
        </h1>
        <p className="promise">
          <span>We know where every ingredient comes from —</span>
          <span>daily meals for corporate teams in Dhaka.</span>
        </p>
        <p className="phone">
          <span className="dot" aria-hidden="true" />
          {CONTACT.phoneDisplay.en}
        </p>
      </div>
      <div className="plate-shadow" aria-hidden="true" />
      <div className="plate">
        <img src={PLATES.hero.large} alt="" />
      </div>
    </main>
  );
}

/** The hero's brush stroke under the accent words (src/components/sections/Hero.tsx), drawn in full. */
function BrushUnderline() {
  return (
    <svg className="underline" viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M3 11 C 60 4, 140 3, 297 8"
        fill="none"
        stroke="#F36F21"
        strokeWidth={7}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
