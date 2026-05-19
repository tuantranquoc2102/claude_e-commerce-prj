import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Mail, Megaphone, Save } from "lucide-react";
import toast from "react-hot-toast";
import { accountApi } from "@/api/account";
import { useAuth } from "@/store/auth";
import { useT, SUPPORTED_LOCALES, type Locale } from "@/i18n";

export default function PreferencesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { t, setLocale } = useT();
  const [form, setForm] = useState({
    locale: "en",
    accept_marketing: false,
    accept_order_emails: true,
  });

  useEffect(() => {
    if (user) {
      setForm({
        locale: user.locale || "en",
        accept_marketing: user.accept_marketing,
        accept_order_emails: user.accept_order_emails,
      });
    }
  }, [user]);

  const saveM = useMutation({
    mutationFn: () => accountApi.updatePreferences(form),
    onSuccess: (updated) => {
      useAuth.setState({ user: updated });
      qc.invalidateQueries();
      if (SUPPORTED_LOCALES.some((l) => l.code === updated.locale)) {
        setLocale(updated.locale as Locale);
      }
      toast.success(t("account.saved"));
    },
    onError: () => toast.error(t("account.save_failed")),
  });

  if (!user) return null;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        {t("account.preferences")}
      </h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveM.mutate();
        }}
        className="card p-6 space-y-5 max-w-2xl"
      >
        <div>
          <label className="label">{t("language.label")}</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUPPORTED_LOCALES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setForm({ ...form, locale: l.code })}
                className={`p-3 rounded-lg border-2 transition flex flex-col items-center gap-1 ${
                  form.locale === l.code
                    ? "border-navy-900 bg-navy-50"
                    : "border-silver-200 hover:border-navy-400"
                }`}
              >
                <span className="text-2xl">{l.flag}</span>
                <span className="text-xs font-medium text-navy-700">
                  {l.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 bg-cyan-accent/5 border border-cyan-accent/30 rounded-lg cursor-pointer">
          <input
            type="checkbox"
            checked={form.accept_order_emails}
            onChange={(e) =>
              setForm({ ...form, accept_order_emails: e.target.checked })
            }
            className="mt-0.5 w-4 h-4 accent-cyan-accent cursor-pointer"
          />
          <span className="flex-1">
            <span className="flex items-center gap-1.5 font-medium text-navy-900">
              <Mail className="w-4 h-4 text-cyan-accent" />
              Order & shipping emails
            </span>
            <span className="text-xs text-navy-500 mt-0.5 block">
              Confirmation, payment, shipping updates. Recommended.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer">
          <input
            type="checkbox"
            checked={form.accept_marketing}
            onChange={(e) =>
              setForm({ ...form, accept_marketing: e.target.checked })
            }
            className="mt-0.5 w-4 h-4 accent-amber-500 cursor-pointer"
          />
          <span className="flex-1">
            <span className="flex items-center gap-1.5 font-medium text-navy-900">
              <Megaphone className="w-4 h-4 text-amber-500" />
              Marketing emails
            </span>
            <span className="text-xs text-navy-500 mt-0.5 block">
              New drops, promotions, feng-shui notes. No spam, monthly only.
            </span>
          </span>
        </label>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saveM.isPending}
            className="btn-primary"
          >
            <Save className="w-4 h-4" />
            {saveM.isPending ? "..." : t("common.save")}
          </button>
        </div>
      </form>
    </div>
  );
}
