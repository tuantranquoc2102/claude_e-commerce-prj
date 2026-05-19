import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import en, { type Dict } from "./dicts/en";
import vi from "./dicts/vi";

export type Locale = "en" | "vi";

export const SUPPORTED_LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
];

const DICTS: Record<Locale, Dict> = { en, vi };

type Path<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends object
    ? Path<T[K], `${P}${P extends "" ? "" : "."}${K}`>
    : `${P}${P extends "" ? "" : "."}${K}`;
}[keyof T & string];

export type TranslationKey = Path<Dict>;

interface I18nContext {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18nContext | null>(null);

const STORAGE_KEY = "locale";

function detectInitial(): Locale {
  const saved = (typeof localStorage !== "undefined" && localStorage.getItem(STORAGE_KEY)) as
    | Locale
    | null;
  if (saved && saved in DICTS) return saved;
  if (typeof navigator !== "undefined") {
    const code = navigator.language?.toLowerCase().split("-")[0];
    if (code && code in DICTS) return code as Locale;
  }
  return "en";
}

function getByPath(obj: any, path: string): string | undefined {
  return path.split(".").reduce((acc, k) => (acc ? acc[k] : undefined), obj);
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectInitial());

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
    document.documentElement.lang = l;
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = DICTS[locale];
      const value =
        getByPath(dict, key) ?? getByPath(DICTS.en, key) ?? key;
      return interpolate(value, vars);
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useT must be used within LanguageProvider");
  return ctx;
}

export function getCurrentLocale(): Locale {
  if (typeof localStorage === "undefined") return "en";
  const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
  return saved && saved in DICTS ? saved : "en";
}
