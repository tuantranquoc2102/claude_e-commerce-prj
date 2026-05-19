import toast from "react-hot-toast";
import { ordersApi } from "./orders";
import { API_URL } from "./client";

export async function triggerDownload(orderId: number, itemId: number) {
  try {
    const { url } = await ordersApi.downloadUrl(orderId, itemId);
    window.open(`${API_URL}${url}`, "_blank", "noopener,noreferrer");
  } catch (e: any) {
    toast.error(e?.response?.data?.detail || "Failed to get download link");
  }
}
