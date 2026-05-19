import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { accountApi } from "@/api/account";
import { useAuth } from "@/store/auth";
import { useT } from "@/i18n";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { token: authToken } = useAuth();
  const { t } = useT();
  const ran = useRef(false);

  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying...");

  const verifyToken = params.get("token") || "";

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    if (!verifyToken) {
      setStatus("error");
      setMessage("Missing token");
      return;
    }
    if (!authToken) {
      navigate(`/login?next=/verify-email?token=${encodeURIComponent(verifyToken)}`, {
        replace: true,
      });
      return;
    }
    accountApi
      .verifyEmail(verifyToken)
      .then((updated) => {
        useAuth.setState({ user: updated });
        setStatus("ok");
        setMessage(t("account.email_verified_toast"));
      })
      .catch((e) => {
        setStatus("error");
        setMessage(e?.response?.data?.detail || "Verification failed");
      });
  }, [verifyToken, authToken, navigate, t]);

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      {status === "loading" && (
        <>
          <Loader2 className="w-12 h-12 mx-auto text-navy-700 animate-spin" />
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            Verifying your email
          </h1>
          <p className="text-navy-500 mt-2">{message}</p>
        </>
      )}
      {status === "ok" && (
        <>
          <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            {t("account.email_verified_toast")}
          </h1>
          <p className="text-navy-500 mt-2">
            Thanks - your email is now verified.
          </p>
          <div className="flex justify-center gap-3 mt-6">
            <Link to="/account" className="btn-secondary">
              {t("account.title")}
            </Link>
            <Link to="/" className="btn-primary">
              {t("nav.home")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
      {status === "error" && (
        <>
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <XCircle className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            Verification failed
          </h1>
          <p className="text-navy-500 mt-2">{message}</p>
          <p className="text-xs text-silver-500 mt-3">
            The link may have expired. Try resending from your account page.
          </p>
          <Link to="/account" className="btn-primary mt-6 inline-flex">
            {t("account.title")}
          </Link>
        </>
      )}
    </div>
  );
}
