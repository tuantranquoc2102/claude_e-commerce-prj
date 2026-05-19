import { api } from "./client";
import type { FooterConfig, HomeConfig } from "@/types";

export const settingsApi = {
  getFooter: () =>
    api.get<FooterConfig>("/settings/footer").then((r) => r.data),
  getHome: () => api.get<HomeConfig>("/settings/home").then((r) => r.data),
};

export const adminSettingsApi = {
  getFooter: () =>
    api.get<FooterConfig>("/admin/settings/footer").then((r) => r.data),
  updateFooter: (data: FooterConfig) =>
    api.put<FooterConfig>("/admin/settings/footer", data).then((r) => r.data),
  getHome: () =>
    api.get<HomeConfig>("/admin/settings/home").then((r) => r.data),
  updateHome: (data: HomeConfig) =>
    api.put<HomeConfig>("/admin/settings/home", data).then((r) => r.data),
};
