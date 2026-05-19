import { api } from "./client";
import type { Address, BankAccount, User } from "@/types";

export const accountApi = {
  me: () => api.get<User>("/account/me").then((r) => r.data),
  updateProfile: (data: Partial<User>) =>
    api.put<User>("/account/me", data).then((r) => r.data),
  updatePreferences: (data: Partial<User>) =>
    api.put<User>("/account/preferences", data).then((r) => r.data),
  changePassword: (current_password: string, new_password: string) =>
    api
      .put<{ ok: true }>("/account/password", { current_password, new_password })
      .then((r) => r.data),
  deleteAccount: (current_password: string) =>
    api.delete("/account", { data: { current_password } }).then((r) => r.data),
  exportData: () => api.get("/account/export").then((r) => r.data),

  listAddresses: () => api.get<Address[]>("/account/addresses").then((r) => r.data),
  createAddress: (data: Partial<Address>) =>
    api.post<Address>("/account/addresses", data).then((r) => r.data),
  updateAddress: (id: number, data: Partial<Address>) =>
    api.put<Address>(`/account/addresses/${id}`, data).then((r) => r.data),
  removeAddress: (id: number) =>
    api.delete(`/account/addresses/${id}`).then((r) => r.data),

  listBankAccounts: () =>
    api.get<BankAccount[]>("/account/bank-accounts").then((r) => r.data),
  createBankAccount: (data: Partial<BankAccount>) =>
    api.post<BankAccount>("/account/bank-accounts", data).then((r) => r.data),
  updateBankAccount: (id: number, data: Partial<BankAccount>) =>
    api.put<BankAccount>(`/account/bank-accounts/${id}`, data).then((r) => r.data),
  removeBankAccount: (id: number) =>
    api.delete(`/account/bank-accounts/${id}`).then((r) => r.data),

  uploadAvatar: (file: File, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    return api
      .post<User>("/account/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress && e.total)
            onProgress(Math.round((e.loaded / e.total) * 100));
        },
      })
      .then((r) => r.data);
  },
  removeAvatar: () => api.delete<User>("/account/avatar").then((r) => r.data),

  sendEmailVerification: () =>
    api
      .post<{ sent: boolean; debug_code: string | null; expires_at: string }>(
        "/account/email/send",
      )
      .then((r) => r.data),
  verifyEmail: (token: string) =>
    api.post<User>("/account/email/verify", { token }).then((r) => r.data),

  sendPhoneOTP: (phone: string) =>
    api
      .post<{ sent: boolean; debug_code: string | null; expires_at: string }>(
        "/account/phone/send",
        { phone },
      )
      .then((r) => r.data),
  verifyPhone: (code: string) =>
    api.post<User>("/account/phone/verify", { code }).then((r) => r.data),
};
