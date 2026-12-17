import { api } from "@/lib/axios"
import { API_ROUTES } from "@/lib/routes"

// GET /api/admin/global-settings → { settings: { max_ltv: "80", ... } } (max_ltv always has a value).
export async function fetchMaxLtv() {
  const response = await api.get<{ settings: Record<string, string> }>(API_ROUTES.admin.globalSettings)
  return response.data?.settings?.max_ltv ?? ""
}

export async function saveMaxLtv(value: string) {
  const response = await api.post(API_ROUTES.admin.globalSettings, { settings: { max_ltv: value } })
  return response.message
}
