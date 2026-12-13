import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const { login } = useAuth()

  // Open the accessible login modal when the page mounts.
  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => dialog?.close()
  }, [])

  function closeModal() {
    if (isSubmitting) return

    dialogRef.current?.close()
    navigate('/', { replace: true })
  }

  // Authenticate the user and prevent duplicate form submissions.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) return

    setError('')
    setIsSubmitting(true)

    try {
      await login({
        email: email.trim(),
        password,
      })

      navigate('/', { replace: true })
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="login-title"
      onCancel={(event) => {
        event.preventDefault()
        closeModal()
      }}
      className="m-auto w-11/12 max-w-[460px] rounded-2xl bg-white p-6 shadow-2xl backdrop:bg-black/40"
    >
      {/* Modal header */}
      <div className="flex items-center justify-between">
        <h1
          id="login-title"
          className="text-xl font-bold text-[#141414]"
        >
          Welcome to Evently
        </h1>

        <button
          type="button"
          onClick={closeModal}
          disabled={isSubmitting}
          aria-label="Close login"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        Sign in to discover events and manage your bookings.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="login-email"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Email address
          </label>

          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            required
            className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#7024F8] focus:ring-2 focus:ring-purple-100"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Password
          </label>

          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            required
            className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-[#7024F8] focus:ring-2 focus:ring-purple-100"
          />
        </div>

        {/* Display authentication errors returned by the backend. */}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full cursor-pointer rounded-xl bg-[#7024F8] py-3 font-semibold text-white transition-colors hover:bg-[#5d1ed1] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="text-center text-sm text-gray-500">
          New to Evently?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#7024F8] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </dialog>
  )
}

export default LoginPage