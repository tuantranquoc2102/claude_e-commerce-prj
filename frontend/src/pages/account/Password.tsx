import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Lock, KeyRound } from "lucide-react";
import toast from "react-hot-toast";
import { accountApi } from "@/api/account";
import { useT } from "@/i18n";

export default function PasswordPage() {
  const { t } = useT();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const changeM = useMutation({
    mutationFn: () => accountApi.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("account.password_changed"));
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("account.password_mismatch"));
      return;
    }
    changeM.mutate();
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        {t("account.password")}
      </h1>

      <form onSubmit={onSubmit} className="card p-6 space-y-4 max-w-md">
        <div className="flex items-center gap-2 text-navy-600 text-sm pb-3 border-b border-silver-200">
          <Lock className="w-4 h-4 text-cyan-accent" />
          <span>Choose a strong password and don't reuse it elsewhere.</span>
        </div>
        <div>
          <label className="label">{t("account.current_password")}</label>
          <input
            type="password"
            required
            autoComplete="current-password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{t("account.new_password")}</label>
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            className="input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{t("account.confirm_password")}</label>
          <input
            type="password"
            required
            autoComplete="new-password"
            className="input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" disabled={changeM.isPending} className="btn-primary">
            <KeyRound className="w-4 h-4" />
            {changeM.isPending ? "..." : t("account.password")}
          </button>
        </div>
      </form>
    </div>
  );
}
