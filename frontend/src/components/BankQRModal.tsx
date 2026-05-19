import { useEffect, useState } from "react";
import { Copy, X, Check, Building2, Banknote } from "lucide-react";
import toast from "react-hot-toast";

interface Props {
  data: {
    order_id: number;
    image_url: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    amount_vnd: number;
    transfer_content: string;
  };
  onClose: () => void;
  onConfirm: () => void;
}

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫";

export default function BankQRModal({ data, onClose, onConfirm }: Props) {
  const [copied, setCopied] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(15 * 60);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success("Copied");
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");

  return (
    <div className="fixed inset-0 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-card-hover w-full max-w-2xl max-h-[95vh] overflow-auto">
        <div className="flex items-center justify-between p-5 border-b border-silver-200">
          <h2 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
            <Banknote className="w-5 h-5 text-cyan-accent" />
            Pay via bank transfer (VietQR)
          </h2>
          <button onClick={onClose} className="text-navy-500 hover:text-navy-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-[260px_1fr] gap-6 p-6">
          <div className="flex flex-col items-center">
            <div className="rounded-xl border-2 border-silver-200 p-2 bg-white">
              <img
                src={data.image_url}
                alt="VietQR"
                className="w-full max-w-[240px] aspect-square object-contain"
              />
            </div>
            <p className="text-xs text-silver-500 mt-3 text-center">
              Scan with any Vietnamese banking app
            </p>
            <div
              className={`mt-3 px-3 py-1 rounded-full text-xs font-mono font-medium ${
                seconds <= 60 ? "bg-red-50 text-red-600" : "bg-navy-50 text-navy-700"
              }`}
            >
              QR expires in {mins}:{secs}
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <Row label="Bank" value={data.bank_name} icon={<Building2 className="w-4 h-4" />} />
            <Row
              label="Account number"
              value={data.account_number}
              copyable
              onCopy={() => copy(data.account_number, "acct")}
              copied={copied === "acct"}
            />
            <Row label="Account name" value={data.account_name} />
            <Row
              label="Amount"
              value={formatVND(data.amount_vnd)}
              valueClass="font-bold text-navy-900 text-base"
              copyable
              onCopy={() => copy(String(data.amount_vnd), "amt")}
              copied={copied === "amt"}
            />
            <Row
              label="Transfer content"
              value={data.transfer_content}
              valueClass="font-mono"
              copyable
              onCopy={() => copy(data.transfer_content, "ref")}
              copied={copied === "ref"}
              note="Important: paste this exact code so we can match the payment"
            />
          </div>
        </div>

        <div className="bg-amber-50 border-t border-amber-200 p-4 text-xs text-amber-800">
          After transferring, click <strong>"I've transferred"</strong>. Order
          stays pending until our staff verifies the bank statement (usually
          within minutes). You'll receive a confirmation email.
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-silver-200">
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button onClick={onConfirm} className="btn-primary">
            <Check className="w-4 h-4" /> I've transferred
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  valueClass = "text-navy-900",
  icon,
  copyable,
  onCopy,
  copied,
  note,
}: {
  label: string;
  value: string;
  valueClass?: string;
  icon?: React.ReactNode;
  copyable?: boolean;
  onCopy?: () => void;
  copied?: boolean;
  note?: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-silver-500 mb-1">
        {label}
      </p>
      <div className="flex items-center gap-2">
        {icon && <span className="text-navy-500">{icon}</span>}
        <span className={`flex-1 ${valueClass}`}>{value}</span>
        {copyable && (
          <button
            onClick={onCopy}
            className="p-1.5 rounded-md hover:bg-silver-100 text-navy-700"
            aria-label="Copy"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
      {note && <p className="text-[11px] text-silver-500 mt-1">{note}</p>}
    </div>
  );
}
