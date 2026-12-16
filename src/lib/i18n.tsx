import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "bn" | "en";
/** Every user-facing string is stored as a Bangla/English pair. */
export type L = { bn: string; en: string };

const STORAGE_KEY = "tobla-lang";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);

const BENGALI = /[ঀ-৿]/;

/**
 * `lang` for a string that is written wholly in English, e.g. the heading "Visit the Kitchen" on the
 * Bangla page: screen readers then read it as English, and English type rules (capitals and tracking
 * on eyebrows, tighter headings) apply to it. Mixed Bangla–English text stays Bangla.
 */
export const langFor = (s: string): "en" | undefined => (BENGALI.test(s) ? undefined : "en");

/**
 * The site is English-only for now. The Bangla text stays in the content files (every string is still a pair) and the
 * Bangla page still works at `?lang=bn`, but nothing links to it: the language toggle (LangToggle) is left out of the
 * header. To bring Bangla back, put <LangToggle /> back in Header.tsx (desktop bar and mobile menu), decide the default
 * here and in src/app (which page is `/`), and see README › Language.
 */
export const DEFAULT_LANG: Lang = "en";

type LangContextValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** pick the active language from a pair */
  t: (pair: L) => string;
  /** localise digits in a plain number string */
  num: (value: string | number) => string;
};

const LangContext = createContext<LangContextValue | null>(null);

type Meta = { title: L; description: L };

/**
 * `initialLang` is the language the server rendered the page in (src/app/page.tsx: English, src/app/bn/page.tsx:
 * Bangla), so the first render in the browser matches the HTML it arrived with.
 */
export function LanguageProvider({ children, meta, initialLang = DEFAULT_LANG }: { children: ReactNode; meta: Meta; initialLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    try {
      // the choice the toggle used to save (every earlier visit saved "bn", the old default): no longer followed
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage can be blocked */
    }
    // /?lang=bn is normally served as the Bangla page already (the rewrite in next.config.ts); if a host skips that
    // rule and sends the English page, switch here
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl === "bn" || fromUrl === "en") setLangState(fromUrl);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = meta.title[lang];
    document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description[lang]);
    // Keep the address in step: ?lang only for the non-default language. A moment later rather than right here:
    // Next.js starts looking after the browser's history in an effect that runs after this one, and only then does
    // a change of address keep the router's own state on the history entry (without it, Forward reloads the page).
    const tidy = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (lang === DEFAULT_LANG) url.searchParams.delete("lang");
      else url.searchParams.set("lang", lang);
      if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    }, 0);
    return () => window.clearTimeout(tidy);
  }, [lang, meta]);

  const setLang = useCallback((next: Lang) => {
    setLangState((prev) => {
      if (prev === next) return prev;
      // soft cross-fade of the page text so the swap never feels jumpy
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce) {
        document
          .getElementById("main")
          ?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
      }
      return next;
    });
  }, []);

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      setLang,
      t: (pair) => pair[lang],
      num: (value) => (lang === "bn" ? toBnDigits(String(value)) : String(value)),
    }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
}
