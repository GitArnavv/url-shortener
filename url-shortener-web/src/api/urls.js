import { apiFetch } from "./client"

export function shortenUrl({ originalUrl, customAlias, expiresAt }) {
  const payload = { originalUrl }
  if (customAlias && customAlias.trim()) {
    payload.customAlias = customAlias.trim()
  }
  if (expiresAt) {
    payload.expiresAt = new Date(expiresAt).toISOString()
  }

  return apiFetch("/api/urls", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getUrls() {
  return apiFetch("/api/urls")
}

export function deleteUrl(id) {
  return apiFetch(`/api/urls/${id}`, {
    method: "DELETE",
  })
}

