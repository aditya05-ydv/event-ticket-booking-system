import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

type LoginMethod = 'SMS' | 'WhatsApp' | 'Gmail' | 'Password'

function LoginPage() {
  const [method, setMethod] = useState<LoginMethod>('SMS')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const dialogRef = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => dialog?.close()
  }, [])

  function closeModal() {
    dialogRef.current?.close()
    navigate('/', { replace: true })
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
          Log in or sign up
        </h1>

        <button
          type="button"
          onClick={closeModal}
          aria-label="Close login"
          className="flex h-8 w-8 cursor-pointer select-none items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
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

      <form
        className="mt-5"
        onSubmit={(event) => event.preventDefault()}
      >
        {/* Mobile number input */}
        {(method === 'SMS' || method === 'WhatsApp') && (
          <div className="flex gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-gray-300 px-3 text-sm font-semibold">
              <svg
                width="22"
                height="15"
                viewBox="0 0 24 16"
                aria-hidden="true"
              >
                <rect width="24" height="16" fill="white" />
                <rect width="24" height="5.33" fill="#FF9933" />
                <rect y="10.67" width="24" height="5.33" fill="#138808" />
                <circle
                  cx="12"
                  cy="8"
                  r="2"
                  fill="none"
                  stroke="#000080"
                  strokeWidth="0.8"
                />
              </svg>

              +91
            </div>

            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              aria-label="Mobile number"
              placeholder="Enter mobile number"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              value={phone}
              onChange={(event) =>
                setPhone(event.target.value.replace(/\D/g, ''))
              }
              required
              className="min-w-0 flex-1 rounded-xl border border-gray-400 px-3 py-3 text-base outline-none focus:border-[#7024F8]"
            />
          </div>
        )}

        {/* Email input */}
        {(method === 'Gmail' || method === 'Password') && (
          <input
            type="email"
            autoComplete="email"
            aria-label="Email address"
            placeholder="Enter email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="w-full rounded-xl border border-gray-400 px-3 py-3 outline-none focus:border-[#7024F8]"
          />
        )}

        {method === 'Password' && (
          <input
            type="password"
            autoComplete="current-password"
            aria-label="Password"
            placeholder="Enter password"
            required
            className="mt-3 w-full rounded-xl border border-gray-400 px-3 py-3 outline-none focus:border-[#7024F8]"
          />
        )}

        {/* OTP delivery methods */}
        {method !== 'Password' && (
          <>
            <p className="mb-2 mt-4 text-xs text-gray-600">
              Send OTP via
            </p>

            <div className="flex flex-wrap gap-2">
              {(['SMS', 'WhatsApp', 'Gmail'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={method === item}
                  onClick={() => setMethod(item)}
                  className={`cursor-pointer rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    method === item
                      ? 'border-[#141414] bg-[#141414] text-white'
                      : 'border-gray-300 bg-white text-[#141414] hover:bg-gray-100'
                  }`}
                >
                  {item === 'SMS' && '▤ '}
                  {item === 'WhatsApp' && '◉ '}
                  {item === 'Gmail' && '✉ '}
                  {item}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Enable submission after backend integration. */}
        <button
          type="submit"
          disabled
          className="mt-7 w-full cursor-not-allowed rounded-xl bg-[#BEBEC2] py-3 font-semibold text-gray-500"
        >
          {method === 'Password' ? 'Sign In' : 'Continue'}
        </button>

        {/* Google authentication */}
        {method === 'Gmail' && (
          <>
            <div className="my-4 flex items-center gap-3">
              <hr className="flex-1 border-gray-200" />
              <span className="text-xs text-gray-500">OR</span>
              <hr className="flex-1 border-gray-200" />
            </div>

            <button
              type="button"
              disabled
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 py-3 text-sm font-semibold disabled:opacity-60"
            >
              <span className="text-lg font-bold text-blue-600">G</span>
              Continue with Google
            </button>
          </>
        )}

        {/* Alternative login method */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() =>
              setMethod(method === 'Password' ? 'SMS' : 'Password')
            }
            className="cursor-pointer text-xs font-medium text-[#7024F8] hover:underline"
          >
            {method === 'Password'
              ? 'Continue with OTP'
              : 'Login with email and password'}
          </button>
        </div>

        <p className="mt-3 text-center text-xs text-gray-500">
          New to Evently?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#7024F8]"
          >
            Create an account
          </Link>
        </p>
      </form>
    </dialog>
  )
}

export default LoginPage