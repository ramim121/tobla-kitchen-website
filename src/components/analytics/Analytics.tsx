import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";

import { ANALYTICS } from "../../lib/analytics";
import { AnalyticsEvents } from "./AnalyticsEvents";

/**
 * Visitor measurement for every page (src/app/layout.tsx). Each tag loads after the page is interactive, so none of
 * them delays the first paint; a tag without an ID is simply not there. IDs and events: src/lib/analytics.ts.
 *
 *  · Vercel Web Analytics + Speed Insights — visitors, pages, referrers, countries, and real-user loading speed, in
 *    the Vercel dashboard. No cookies. On every Vercel deployment unless NEXT_PUBLIC_VERCEL_ANALYTICS=off.
 *  · Google Analytics 4, Google Tag Manager, Meta Pixel, Microsoft Clarity — when their IDs are set.
 */
export function Analytics() {
  // Vercel's scripts are served by Vercel itself (/_vercel/…), so they only exist on a Vercel deployment
  // (NEXT_PUBLIC_VERCEL_ANALYTICS: "off" leaves them out there too; "on" forces them, which the checks use)
  const flag = process.env.NEXT_PUBLIC_VERCEL_ANALYTICS;
  const onVercel = flag === "on" || (flag !== "off" && Boolean(process.env.VERCEL));
  const { ga4, gtm, metaPixel, clarity } = ANALYTICS;

  return (
    <>
      {onVercel && <VercelAnalytics />}
      {onVercel && <SpeedInsights />}

      {gtm && <GoogleTagManager gtmId={gtm} />}
      {ga4 && <GoogleAnalytics gaId={ga4} />}

      {metaPixel && (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixel}');fbq('track','PageView');`}
          </Script>
          <noscript>
            <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${metaPixel}&ev=PageView&noscript=1`} />
          </noscript>
        </>
      )}

      {clarity && (
        <Script id="ms-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarity}");`}
        </Script>
      )}

      <AnalyticsEvents />
    </>
  );
}
