import { Link, Route, Routes } from "react-router"
import Login from "./Login"
import Signup from "./Signup"
import ShortenForm from "./ShortenForm"
import ProtectedRoute from "./ProtectedRoute"

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#FAFAFA]">
      <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-6 text-center">
        <p className="font-mono text-xs text-[#71717A]">404</p>
        <h1 className="mt-1 text-base font-semibold text-[#09090B]">Page not found</h1>
        <p className="mt-1 text-sm text-[#71717A]">
          The requested route does not exist.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center justify-center rounded-md bg-[#09090B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#27272A] transition-colors duration-150"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <ShortenForm />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App

