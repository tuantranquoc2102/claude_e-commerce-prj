import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, AlertTriangle, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { accountApi } from "@/api/account";
import { useAuth } from "@/store/auth";
import { useT } from "@/i18n";

export default function DangerZonePage() {
  const { t } = useT();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");

  const exportM = useMutation({
    mutationFn: accountApi.exportData,
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ocean-store-account-${user?.id}-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported");
    },
    onError: () => toast.error(t("account.save_failed")),
  });

  const deactivateM = useMutation({
    mutationFn: () => accountApi.deleteAccount(password),
    onSuccess: () => {
      toast.success(t("account.deactivated"));
      logout();
      navigate("/", { replace: true });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        {t("account.danger")}
      </h1>

      <div className="space-y-4 max-w-2xl">
        <div className="card p-6">
          <h2 className="font-semibold text-navy-900 flex items-center gap-2">
            <Download className="w-5 h-5 text-cyan-accent" />
            {t("account.download_data")}
          </h2>
          <p className="text-sm text-navy-500 mt-2">
            Get a JSON file with your profile, addresses, bank accounts, and
            orders. Safe to download anytime.
          </p>
          <button
            onClick={() => exportM.mutate()}
            disabled={exportM.isPending}
            className="btn-secondary mt-4"
          >
            <Download className="w-4 h-4" />
            {exportM.isPending ? "..." : t("account.download_data")}
          </button>
        </div>

        <div className="card p-6 border-2 border-red-200 bg-red-50/30">
          <h2 className="font-semibold text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            {t("account.delete_account")}
          </h2>
          <p className="text-sm text-navy-700 mt-2">
            {t("account.delete_warning")}
          </p>

          <div className="mt-4">
            <label className="label">{t("account.type_password_to_confirm")}</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            onClick={() => {
              if (!password) {
                toast.error("Please enter your password");
                return;
              }
              if (
                confirm(
                  "This will deactivate your account. Are you absolutely sure?",
                )
              ) {
                deactivateM.mutate();
              }
            }}
            disabled={deactivateM.isPending || !password}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            {deactivateM.isPending ? "..." : t("account.delete_account")}
          </button>
        </div>
      </div>
    </div>
  );
}
