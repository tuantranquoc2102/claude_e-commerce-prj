import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Star, X, Banknote, CreditCard } from "lucide-react";
import toast from "react-hot-toast";
import { accountApi } from "@/api/account";
import { useT } from "@/i18n";
import type { BankAccount } from "@/types";

interface Form {
  id?: number;
  bank_name: string;
  bank_bin: string;
  account_number: string;
  account_holder: string;
  branch: string;
  is_default: boolean;
}

const empty: Form = {
  bank_name: "",
  bank_bin: "",
  account_number: "",
  account_holder: "",
  branch: "",
  is_default: false,
};

const POPULAR_BANKS = [
  { bin: "970422", name: "MB Bank" },
  { bin: "970436", name: "Vietcombank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970416", name: "ACB" },
  { bin: "970432", name: "VPBank" },
  { bin: "970418", name: "BIDV" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970423", name: "TPBank" },
];

const maskAccount = (n: string) => {
  if (n.length <= 4) return n;
  return "•••• •••• " + n.slice(-4);
};

export default function BankAccountsPage() {
  const qc = useQueryClient();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: accountApi.listBankAccounts,
  });

  const saveM = useMutation({
    mutationFn: () =>
      form.id
        ? accountApi.updateBankAccount(form.id, form)
        : accountApi.createBankAccount(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bank-accounts"] });
      setOpen(false);
      toast.success(t("account.saved"));
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  const removeM = useMutation({
    mutationFn: (id: number) => accountApi.removeBankAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bank-accounts"] });
      toast.success(t("common.delete"));
    },
  });

  const setDefault = useMutation({
    mutationFn: (b: BankAccount) =>
      accountApi.updateBankAccount(b.id, { is_default: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-accounts"] }),
  });

  const startEdit = (b: BankAccount) => {
    setForm({
      id: b.id,
      bank_name: b.bank_name,
      bank_bin: b.bank_bin,
      account_number: b.account_number,
      account_holder: b.account_holder,
      branch: b.branch,
      is_default: b.is_default,
    });
    setOpen(true);
  };

  const pickBank = (bin: string, name: string) => {
    setForm((f) => ({ ...f, bank_bin: bin, bank_name: name }));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          {t("account.bank")}
        </h1>
        <button
          onClick={() => {
            setForm(empty);
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> {t("account.add_new")}
        </button>
      </div>

      <p className="text-sm text-silver-500 mb-4">
        Used for refunds and as a record of your bank info. Account numbers are
        masked in the list view.
      </p>

      {isLoading ? (
        <p className="text-navy-500">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-silver-500">
          <Banknote className="w-10 h-10 mx-auto text-silver-400 mb-3" />
          {t("account.no_bank")}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {items.map((b) => (
            <div
              key={b.id}
              className={`card p-5 relative overflow-hidden ${
                b.is_default ? "ring-1 ring-cyan-accent/40" : ""
              }`}
            >
              <CreditCard className="absolute -right-3 -bottom-3 w-24 h-24 text-navy-50" />
              <div className="relative">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-xs text-silver-500 uppercase tracking-wider">
                      {b.bank_name}
                    </p>
                    <p className="font-mono text-lg text-navy-900 mt-1 tracking-wider">
                      {maskAccount(b.account_number)}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => startEdit(b)}
                      className="p-1 text-navy-700 hover:text-navy-900"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(t("account.confirm_delete")))
                          removeM.mutate(b.id);
                      }}
                      className="p-1 text-silver-500 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-navy-700">
                  <span className="text-silver-500">Holder:</span>{" "}
                  {b.account_holder}
                </p>
                {b.branch && (
                  <p className="text-xs text-silver-500 mt-0.5">{b.branch}</p>
                )}
                <div className="mt-3 flex items-center justify-between">
                  {b.is_default ? (
                    <span className="chip bg-cyan-accent/15 text-ocean-deep flex items-center gap-1">
                      <Star className="w-3 h-3 fill-current" /> {t("account.default")}
                    </span>
                  ) : (
                    <button
                      onClick={() => setDefault.mutate(b)}
                      className="text-xs text-ocean-deep hover:underline flex items-center gap-1"
                    >
                      <Star className="w-3 h-3" /> {t("account.set_default")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-lg max-h-[95vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? t("common.edit") : t("account.add_new")}
              </h2>
              <button onClick={() => setOpen(false)} className="text-navy-500 hover:text-navy-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveM.mutate();
              }}
              className="p-5 space-y-3"
            >
              <div>
                <label className="label">Popular banks</label>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_BANKS.map((b) => (
                    <button
                      key={b.bin}
                      type="button"
                      onClick={() => pickBank(b.bin, b.name)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition ${
                        form.bank_bin === b.bin
                          ? "bg-navy-900 text-white border-navy-900"
                          : "bg-white text-navy-700 border-silver-300 hover:border-navy-400"
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-[2fr_1fr] gap-3">
                <div>
                  <label className="label">Bank name</label>
                  <input
                    className="input"
                    required
                    value={form.bank_name}
                    onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">VietQR BIN</label>
                  <input
                    className="input font-mono text-xs"
                    value={form.bank_bin}
                    onChange={(e) => setForm({ ...form, bank_bin: e.target.value })}
                    placeholder="970422"
                  />
                </div>
              </div>
              <div>
                <label className="label">Account number</label>
                <input
                  className="input font-mono"
                  required
                  value={form.account_number}
                  onChange={(e) =>
                    setForm({ ...form, account_number: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Account holder</label>
                <input
                  className="input"
                  required
                  value={form.account_holder}
                  onChange={(e) =>
                    setForm({ ...form, account_holder: e.target.value })
                  }
                  placeholder="NGUYEN VAN A"
                />
              </div>
              <div>
                <label className="label">Branch (optional)</label>
                <input
                  className="input"
                  value={form.branch}
                  onChange={(e) => setForm({ ...form, branch: e.target.value })}
                />
              </div>
              <label className="flex items-start gap-3 p-3 bg-cyan-accent/5 border border-cyan-accent/30 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_default}
                  onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-cyan-accent cursor-pointer"
                />
                <span className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
                  <Star className="w-4 h-4 text-cyan-accent" />
                  {t("account.default")}
                </span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
                  {t("common.cancel")}
                </button>
                <button type="submit" disabled={saveM.isPending} className="btn-primary">
                  {saveM.isPending ? "..." : t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
