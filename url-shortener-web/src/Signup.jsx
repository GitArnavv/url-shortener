import { useMutation } from "@tanstack/react-query"
import { Link, useNavigate } from "react-router"
import { signup } from "./api/auth"

function Signup() {
  const navigate = useNavigate()

  const { mutate, isPending, error } = useMutation({
    mutationFn: signup,
    onSuccess: () => {
      navigate("/login?signup=1")
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    mutate({
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#FAFAFA]">
      <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-6">
        <div className="mb-5 flex items-center gap-2">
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
          <span className="text-sm font-semibold tracking-tight text-[#09090B]">Shortener</span>
        </div>

        <h1 className="text-lg font-semibold text-[#09090B]">Create account</h1>
        <p className="mt-1 text-xs text-[#71717A]">Set up your account to shorten and track URLs.</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-[#09090B] mb-1">
              Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Jane Doe"
              className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#09090B] mb-1">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#09090B] mb-1">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none transition-colors duration-150"
            />
          </div>

          {error && (
            <p className="text-xs text-[#DC2626]" role="alert">
              {error.message}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-md bg-[#09090B] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
          >
            {isPending ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-xs text-[#71717A]">
          Already have an account?{" "}
          <Link to="/login" className="text-[#2563EB] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Signup

