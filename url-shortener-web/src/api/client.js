import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from "./token"

const API_URL = import.meta.env.VITE_API_URL ?? ""

function sendRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  }
  const token = getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })
}

async function refreshAccessToken() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })

    if (!res.ok) return false

    const data = await res.json()
    saveTokens(data)
    return true
  } catch {
    return false
  }
}

export async function apiFetch(path, options = {}) {
  let res = await sendRequest(path, options)

  if (res.status === 401 && getRefreshToken()) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      res = await sendRequest(path, options)
    } else {
      clearTokens()
      window.location.href = "/login"
      throw new Error("Session expired")
    }
  }

  if (res.status === 204) {
    return null
  }

  let body = null
  const text = await res.text()
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = { message: text }
    }
  }

  if (!res.ok) {
    const serverMessage =
      body?.message ??
      body?.error ??
      (body && typeof body === "object" ? Object.values(body)[0] : null) ??
      `Request failed (${res.status})`
    throw new Error(String(serverMessage))
  }

  return body
}

