import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Globe, Check } from "lucide-react";
import { SUPPORTED_LOCALES, useT, type Locale } from "@/i18n";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const current = SUPPORTED_LOCALES.find((l) => l.code === locale);

  const onPick = (code: Locale) => {
    setLocale(code);
    setOpen(false);
    qc.invalidateQueries();
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-10 h-10 sm:w-auto sm:px-2.5 sm:gap-1.5 rounded-lg flex items-center justify-center text-navy-700 hover:bg-navy-50 transition"
        aria-label="Switch language"
      >
        <Globe className="w-4 h-4" />
        <span className="hidden sm:inline text-xs font-medium uppercase">
          {current?.code}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 min-w-[170px] bg-white rounded-lg shadow-card-hover border border-silver-200 py-1 z-50 animate-fade-in">
          {SUPPORTED_LOCALES.map((l) => {
            const active = l.code === locale;
            return (
              <button
                key={l.code}
                onClick={() => onPick(l.code)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition ${
                  active
                    ? "bg-navy-50 text-navy-900 font-medium"
                    : "text-navy-700 hover:bg-navy-50"
                }`}
              >
                <span className="text-base">{l.flag}</span>
                <span className="flex-1">{l.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-cyan-accent" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
