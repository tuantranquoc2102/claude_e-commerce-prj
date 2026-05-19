import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Save,
  Mail,
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Send,
  Smartphone,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { accountApi } from "@/api/account";
import { resolveImage } from "@/api/client";
import { useAuth } from "@/store/auth";
import { useT } from "@/i18n";

export default function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { t } = useT();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    bio: "",
  });
  const [phoneDirty, setPhoneDirty] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpStage, setOtpStage] = useState<"idle" | "sent">("idle");
  const [otpExpires, setOtpExpires] = useState<string | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name,
        phone: user.phone || "",
        bio: user.bio || "",
      });
      setPhoneDirty(false);
      setOtpStage("idle");
    }
  }, [user]);

  const setUser = (u: any) => useAuth.setState({ user: u });

  const saveM = useMutation({
    mutationFn: () => accountApi.updateProfile(form),
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries();
      toast.success(t("account.saved"));
    },
    onError: () => toast.error(t("account.save_failed")),
  });

  const uploadAvatarM = useMutation({
    mutationFn: (file: File) =>
      accountApi.uploadAvatar(file, (pct) => setUploadPct(pct)),
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries();
      setUploadPct(null);
      toast.success(t("account.saved"));
    },
    onError: (e: any) => {
      setUploadPct(null);
      toast.error(e?.response?.data?.detail || t("account.save_failed"));
    },
  });

  const removeAvatarM = useMutation({
    mutationFn: () => accountApi.removeAvatar(),
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries();
      toast.success(t("account.saved"));
    },
  });

  const sendEmailM = useMutation({
    mutationFn: () => accountApi.sendEmailVerification(),
    onSuccess: () => toast.success(t("account.verification_sent")),
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  const sendPhoneM = useMutation({
    mutationFn: () => accountApi.sendPhoneOTP(form.phone),
    onSuccess: (res) => {
      setOtpStage("sent");
      setOtpExpires(res.expires_at);
      toast.success(
        res.debug_code
          ? `${t("account.otp_sent")} · DEBUG: ${res.debug_code}`
          : t("account.otp_sent"),
        { duration: res.debug_code ? 8000 : 4000 },
      );
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  const verifyPhoneM = useMutation({
    mutationFn: () => accountApi.verifyPhone(otp),
    onSuccess: (updated) => {
      setUser(updated);
      qc.invalidateQueries();
      setOtpStage("idle");
      setOtp("");
      setOtpExpires(null);
      toast.success(t("account.phone_verified_toast"));
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  if (!user) return null;

  const emailVerified = !!user.email_verified_at;
  const phoneVerified =
    !!user.phone_verified_at && user.phone === form.phone && !phoneDirty;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        {t("account.profile")}
      </h1>

      <div className="card p-6 max-w-2xl">
        <div className="flex items-center gap-5 pb-6 border-b border-silver-200 mb-6">
          <div className="relative group">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative w-24 h-24 rounded-full overflow-hidden bg-wave-gradient flex items-center justify-center text-white text-3xl font-semibold border-2 border-silver-200 hover:border-navy-700 transition"
              disabled={uploadAvatarM.isPending}
            >
              {user.avatar_url ? (
                <img
                  src={resolveImage(user.avatar_url)}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                user.full_name.charAt(0).toUpperCase()
              )}
              <span className="absolute inset-0 bg-navy-900/60 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-xs gap-1">
                {uploadPct !== null ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {uploadPct}%
                  </>
                ) : (
                  <>
                    <Camera className="w-5 h-5" />
                    {t("account.avatar_click")}
                  </>
                )}
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.gif,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadAvatarM.mutate(f);
                e.target.value = "";
              }}
            />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-navy-900">{user.full_name}</p>
            <p className="text-sm text-silver-500">{user.email}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn-secondary text-xs py-1.5"
                disabled={uploadAvatarM.isPending}
              >
                <Camera className="w-3.5 h-3.5" />
                {t("account.avatar_click")}
              </button>
              {user.avatar_url && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(t("account.confirm_delete")))
                      removeAvatarM.mutate();
                  }}
                  className="text-xs text-silver-500 hover:text-red-500 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  {t("account.avatar_remove")}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="label flex items-center justify-between">
              <span>Email</span>
              {emailVerified ? (
                <span className="chip bg-green-100 text-green-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> {t("account.verified")}
                </span>
              ) : (
                <span className="chip bg-amber-100 text-amber-700 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {t("account.not_verified")}
                </span>
              )}
            </label>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-silver-50 border border-silver-200 text-navy-700">
              <Mail className="w-4 h-4 text-silver-500" />
              <span className="flex-1 truncate">{user.email}</span>
            </div>
            {!emailVerified && (
              <button
                type="button"
                onClick={() => sendEmailM.mutate()}
                disabled={sendEmailM.isPending}
                className="text-xs text-ocean-deep hover:underline mt-1.5 inline-flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
                {sendEmailM.isPending ? "..." : t("account.send_verification")}
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">{t("auth.full_name")}</label>
              <input
                className="input"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label flex items-center justify-between">
                <span>Phone</span>
                {form.phone && phoneVerified && (
                  <span className="chip bg-green-100 text-green-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {t("account.verified")}
                  </span>
                )}
                {form.phone && !phoneVerified && (
                  <span className="chip bg-amber-100 text-amber-700 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {t("account.not_verified")}
                  </span>
                )}
              </label>
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder="+84..."
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value });
                    setPhoneDirty(true);
                    setOtpStage("idle");
                  }}
                />
                {form.phone && !phoneVerified && (
                  <button
                    type="button"
                    onClick={() => sendPhoneM.mutate()}
                    disabled={sendPhoneM.isPending || !form.phone}
                    className="btn-secondary text-xs py-1.5 px-3 whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    {sendPhoneM.isPending ? "..." : t("account.send_otp")}
                  </button>
                )}
              </div>

              {otpStage === "sent" && (
                <div className="mt-2 flex gap-2 animate-fade-in">
                  <input
                    className="input flex-1 font-mono tracking-widest text-center"
                    placeholder="123456"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  />
                  <button
                    type="button"
                    onClick={() => verifyPhoneM.mutate()}
                    disabled={verifyPhoneM.isPending || otp.length !== 6}
                    className="btn-primary text-xs py-1.5 px-4"
                  >
                    {verifyPhoneM.isPending ? "..." : t("account.verify")}
                  </button>
                </div>
              )}
              {otpExpires && otpStage === "sent" && (
                <p className="text-[11px] text-silver-500 mt-1">
                  Expires at {new Date(otpExpires).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="label">Bio</label>
            <textarea
              className="input min-h-[100px]"
              placeholder="Tell us a bit about yourself..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => saveM.mutate()}
              disabled={saveM.isPending}
              className="btn-primary"
            >
              <Save className="w-4 h-4" />
              {saveM.isPending ? "..." : t("common.save")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
