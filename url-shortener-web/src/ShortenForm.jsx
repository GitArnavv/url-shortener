import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { logout } from "./api/auth"
import { getStoredUser } from "./api/token"
import { deleteUrl, getUrls, shortenUrl } from "./api/urls"

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

function formatDate(isoString) {
  if (!isoString) return "—"
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function ShortenForm() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const user = getStoredUser()

  const [originalUrl, setOriginalUrl] = useState("")
  const [customAlias, setCustomAlias] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [showOptions, setShowOptions] = useState(false)
  const [validationError, setValidationError] = useState("")
  const [copiedId, setCopiedId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const {
    data: urls = [],
    isLoading: isLoadingUrls,
    error: listError,
  } = useQuery({
    queryKey: ["urls"],
    queryFn: getUrls,
  })

  const createMutation = useMutation({
    mutationFn: shortenUrl,
    onSuccess: () => {
      setOriginalUrl("")
      setCustomAlias("")
      setExpiresAt("")
      setValidationError("")
      queryClient.invalidateQueries({ queryKey: ["urls"] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteUrl,
    onSuccess: () => {
      setConfirmDeleteId(null)
      queryClient.invalidateQueries({ queryKey: ["urls"] })
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!isValidHttpUrl(originalUrl)) {
      setValidationError("Invalid URL")
      return
    }
    setValidationError("")
    createMutation.mutate({
      originalUrl: originalUrl.trim(),
      customAlias,
      expiresAt,
    })
  }

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text)
    setCopiedId(key)
    setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev))
    }, 1500)
  }

  const handleLogout = () => {
    logout()
    queryClient.clear()
    navigate("/login", { replace: true })
  }

  const activeError = validationError || createMutation.error?.message

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B]">
      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <svg
              className="h-4 w-4 text-[#09090B]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span className="text-sm font-semibold tracking-tight">Shortener</span>
          </div>

          <div className="flex items-center gap-3">
            {user?.email && (
              <span className="hidden sm:inline font-mono text-xs text-[#71717A]">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors duration-150 cursor-pointer"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <section className="rounded-lg border border-[#E4E4E7] bg-white p-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={originalUrl}
                onChange={(e) => {
                  setOriginalUrl(e.target.value)
                  if (validationError) setValidationError("")
                }}
                placeholder="Paste a URL"
                aria-label="Destination URL"
                className="flex-1 rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
              />
              <button
                type="button"
                onClick={() => setShowOptions((prev) => !prev)}
                className="rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#71717A] hover:text-[#09090B] hover:bg-[#F4F4F5] transition-colors duration-150 cursor-pointer"
              >
                {showOptions ? "Hide options" : "Options"}
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-md bg-[#09090B] px-4 py-2 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
              >
                {createMutation.isPending ? "Shortening..." : "Shorten"}
              </button>
            </div>

            {showOptions && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="customAlias" className="block text-xs font-medium text-[#71717A] mb-1">
                    Custom alias (optional)
                  </label>
                  <input
                    id="customAlias"
                    type="text"
                    value={customAlias}
                    onChange={(e) => setCustomAlias(e.target.value)}
                    placeholder="e.g. docs-v1"
                    className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
                  />
                </div>
                <div>
                  <label htmlFor="expiresAt" className="block text-xs font-medium text-[#71717A] mb-1">
                    Expiration date (optional)
                  </label>
                  <input
                    id="expiresAt"
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
                  />
                </div>
              </div>
            )}

            {activeError && (
              <p className="text-xs text-[#DC2626]" role="alert">
                {activeError}
              </p>
            )}
          </form>

          {createMutation.data && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-[#71717A]">Created</span>
                <a
                  href={createMutation.data.shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs font-medium text-[#2563EB] hover:underline truncate"
                >
                  {createMutation.data.shortUrl}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(createMutation.data.shortUrl, "latest")}
                  className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors duration-150 cursor-pointer"
                >
                  {copiedId === "latest" ? "Copied" : "Copy"}
                </button>
                <a
                  href={createMutation.data.shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors duration-150"
                >
                  Open
                </a>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E4E4E7] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Links
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#71717A]">
              {urls.length}
            </span>
          </div>

          {isLoadingUrls ? (
            <div className="px-5 py-10 text-center text-xs text-[#71717A]">
              Loading links...
            </div>
          ) : listError ? (
            <div className="px-5 py-10 text-center text-xs text-[#DC2626]">
              {listError.message}
            </div>
          ) : urls.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#71717A]">
              No links yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                    <th className="py-2.5 pl-5 pr-3">Short URL</th>
                    <th className="py-2.5 px-3">Destination</th>
                    <th className="py-2.5 px-3 text-right">Clicks</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3">Expires</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] text-xs">
                  {urls.map((url) => (
                    <tr key={url.id} className="hover:bg-[#FAFAFA] transition-colors duration-150">
                      <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(url.shortUrl, url.id)}
                            title="Copy short URL"
                            className="font-mono font-medium text-[#2563EB] hover:underline cursor-pointer text-left"
                          >
                            {copiedId === url.id ? "Copied" : url.shortCode}
                          </button>
                          <a
                            href={url.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${url.shortCode}`}
                            className="text-[#71717A] hover:text-[#09090B]"
                          >
                            ↗
                          </a>
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <span
                          title={url.originalUrl}
                          className="block truncate text-[#09090B]"
                        >
                          {url.originalUrl}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#09090B]">
                        {url.clickCount}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums text-[#71717A]">
                        {formatDate(url.createdAt)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums text-[#71717A]">
                        {formatDate(url.expiresAt)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            url.active
                              ? "bg-[#F4F4F5] text-[#09090B]"
                              : "bg-[#FEF2F2] text-[#DC2626]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              url.active ? "bg-[#16A34A]" : "bg-[#DC2626]"
                            }`}
                          />
                          {url.active ? "Active" : "Expired"}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        {confirmDeleteId === url.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(url.id)}
                              className="rounded border border-[#DC2626] bg-[#DC2626] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[#B91C1C] transition-colors duration-150 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#71717A] hover:text-[#09090B] transition-colors duration-150 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(url.id)}
                            className="text-xs text-[#71717A] hover:text-[#DC2626] transition-colors duration-150 cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default ShortenForm

