import { useState } from "react";
import { Languages, ChevronDown, ChevronRight } from "lucide-react";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n";
import RichTextEditor from "@/components/RichTextEditor";
import type { TranslationsMap } from "@/types";

export interface TranslationField {
  key: string;
  label: string;
  kind?: "input" | "textarea" | "rich";
  placeholder?: string;
}

interface Props {
  value: TranslationsMap | undefined;
  onChange: (next: TranslationsMap) => void;
  fields: TranslationField[];
  defaultLocale?: Locale;
}

export default function TranslationsPanel({
  value,
  onChange,
  fields,
  defaultLocale = "en",
}: Props) {
  const targetLocales = SUPPORTED_LOCALES.filter((l) => l.code !== defaultLocale);
  const [open, setOpen] = useState(true);

  const update = (locale: string, key: string, v: string) => {
    const next: TranslationsMap = { ...(value || {}) };
    next[locale] = { ...(next[locale] || {}), [key]: v };
    onChange(next);
  };

  const filledCount = (locale: string) => {
    const bucket = value?.[locale] || {};
    return fields.filter((f) => (bucket[f.key] ?? "").trim() !== "").length;
  };

  return (
    <div className="rounded-lg border border-cyan-accent/30 bg-cyan-accent/5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-navy-900">
          {open ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
          <Languages className="w-4 h-4 text-cyan-accent" />
          Translations
        </span>
        <span className="flex gap-1.5">
          {targetLocales.map((l) => {
            const n = filledCount(l.code);
            return (
              <span
                key={l.code}
                className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                  n > 0
                    ? "bg-cyan-accent/20 text-ocean-deep"
                    : "bg-silver-200 text-silver-600"
                }`}
                title={`${l.label}: ${n}/${fields.length} fields filled`}
              >
                {l.flag} {l.code} {n}/{fields.length}
              </span>
            );
          })}
        </span>
      </button>

      {open && (
        <div className="border-t border-cyan-accent/20 p-4 space-y-5">
          {targetLocales.length === 0 ? (
            <p className="text-xs text-silver-500">
              Only the default locale is configured.
            </p>
          ) : (
            targetLocales.map((l) => (
              <div key={l.code}>
                <p className="flex items-center gap-2 text-xs font-semibold text-navy-900 mb-2 uppercase tracking-wider">
                  <span className="text-base leading-none">{l.flag}</span>
                  <span>{l.label}</span>
                  <code className="ml-1 text-silver-500 normal-case">{l.code}</code>
                </p>
                <div className="space-y-3 pl-1">
                  {fields.map((f) => {
                    const current = value?.[l.code]?.[f.key] ?? "";
                    if (f.kind === "rich") {
                      return (
                        <div key={f.key}>
                          <label className="label">{f.label}</label>
                          <RichTextEditor
                            value={current}
                            onChange={(v) => update(l.code, f.key, v)}
                            placeholder={f.placeholder}
                            minHeight="160px"
                          />
                        </div>
                      );
                    }
                    if (f.kind === "textarea") {
                      return (
                        <div key={f.key}>
                          <label className="label">{f.label}</label>
                          <textarea
                            className="input min-h-[80px]"
                            value={current}
                            onChange={(e) => update(l.code, f.key, e.target.value)}
                            placeholder={f.placeholder}
                          />
                        </div>
                      );
                    }
                    return (
                      <div key={f.key}>
                        <label className="label">{f.label}</label>
                        <input
                          className="input"
                          value={current}
                          onChange={(e) => update(l.code, f.key, e.target.value)}
                          placeholder={f.placeholder}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
          <p className="text-[11px] text-silver-500">
            Empty fields fall back to the default locale at runtime.
          </p>
        </div>
      )}
    </div>
  );
}
