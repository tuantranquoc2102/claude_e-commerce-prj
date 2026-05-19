import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  X,
  MapPin,
  Truck,
  Receipt,
} from "lucide-react";
import toast from "react-hot-toast";
import { accountApi } from "@/api/account";
import { useT } from "@/i18n";
import type { Address } from "@/types";

interface Form {
  id?: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
}

const empty: Form = {
  label: "",
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "Vietnam",
  is_default_shipping: false,
  is_default_billing: false,
};

export default function AddressesPage() {
  const qc = useQueryClient();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ["addresses"],
    queryFn: accountApi.listAddresses,
  });

  const saveM = useMutation({
    mutationFn: () =>
      form.id
        ? accountApi.updateAddress(form.id, form)
        : accountApi.createAddress(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["addresses"] });
      setOpen(false);
      toast.success(t("account.saved"));
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || t("account.save_failed")),
  });

  const removeM = useMutation({
    mutationFn: (id: number) => accountApi.removeAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["addresses"] });
      toast.success(t("common.delete"));
    },
  });

  const setDefaultShipping = useMutation({
    mutationFn: (a: Address) =>
      accountApi.updateAddress(a.id, { is_default_shipping: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["addresses"] }),
  });

  const startEdit = (a: Address) => {
    setForm({
      id: a.id,
      label: a.label,
      full_name: a.full_name,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      postal_code: a.postal_code,
      country: a.country,
      is_default_shipping: a.is_default_shipping,
      is_default_billing: a.is_default_billing,
    });
    setOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          {t("account.addresses")}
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

      {isLoading ? (
        <p className="text-navy-500">{t("common.loading")}</p>
      ) : addresses.length === 0 ? (
        <div className="card p-10 text-center text-silver-500">
          <MapPin className="w-10 h-10 mx-auto text-silver-400 mb-3" />
          {t("account.no_addresses")}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <div
              key={a.id}
              className={`card p-5 ${
                a.is_default_shipping ? "ring-1 ring-cyan-accent/40" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {a.label && (
                    <span className="chip bg-navy-50 text-navy-800 font-medium">
                      {a.label}
                    </span>
                  )}
                  {a.is_default_shipping && (
                    <span className="chip bg-cyan-accent/15 text-ocean-deep flex items-center gap-1">
                      <Truck className="w-3 h-3" /> {t("account.default_shipping")}
                    </span>
                  )}
                  {a.is_default_billing && (
                    <span className="chip bg-amber-100 text-amber-700 flex items-center gap-1">
                      <Receipt className="w-3 h-3" /> {t("account.default_billing")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => startEdit(a)}
                    className="p-1 text-navy-700 hover:text-navy-900"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(t("account.confirm_delete"))) removeM.mutate(a.id);
                    }}
                    className="p-1 text-silver-500 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="font-semibold text-navy-900">{a.full_name}</p>
              <p className="text-sm text-navy-700 mt-0.5">{a.line1}</p>
              {a.line2 && <p className="text-sm text-navy-700">{a.line2}</p>}
              <p className="text-sm text-navy-700">
                {[a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
              </p>
              <p className="text-sm text-navy-700">{a.country}</p>
              {a.phone && (
                <p className="text-xs text-silver-500 mt-1">📞 {a.phone}</p>
              )}
              {!a.is_default_shipping && (
                <button
                  onClick={() => setDefaultShipping.mutate(a)}
                  className="mt-3 text-xs text-ocean-deep hover:underline flex items-center gap-1"
                >
                  <Star className="w-3 h-3" /> {t("account.set_default")}
                </button>
              )}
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
              className="p-5 grid grid-cols-2 gap-3"
            >
              <div className="col-span-2">
                <label className="label">Label (Home, Work...)</label>
                <input
                  className="input"
                  placeholder="Home"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                />
              </div>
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
                <label className="label">Phone</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className="label">Address line 1</label>
                <input
                  className="input"
                  required
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className="label">Address line 2</label>
                <input
                  className="input"
                  value={form.line2}
                  onChange={(e) => setForm({ ...form, line2: e.target.value })}
                />
              </div>
              <div>
                <label className="label">City</label>
                <input
                  className="input"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div>
                <label className="label">State / Province</label>
                <input
                  className="input"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Postal code</label>
                <input
                  className="input"
                  value={form.postal_code}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Country</label>
                <input
                  className="input"
                  required
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
              </div>

              <label className="col-span-2 flex items-start gap-3 p-3 bg-cyan-accent/5 border border-cyan-accent/30 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_default_shipping}
                  onChange={(e) =>
                    setForm({ ...form, is_default_shipping: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-cyan-accent cursor-pointer"
                />
                <span className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
                  <Truck className="w-4 h-4 text-cyan-accent" />
                  {t("account.default_shipping")}
                </span>
              </label>
              <label className="col-span-2 flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_default_billing}
                  onChange={(e) =>
                    setForm({ ...form, is_default_billing: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-amber-500 cursor-pointer"
                />
                <span className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
                  <Receipt className="w-4 h-4 text-amber-500" />
                  {t("account.default_billing")}
                </span>
              </label>

              <div className="col-span-2 flex justify-end gap-2 pt-2">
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
