import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const categories = [
  { label: 'All Events', value: '' },
  { label: 'Concerts', value: 'concert' },
  { label: 'Conferences', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
]

function ProfileIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </svg>
  )
}

function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [isAccountMenuOpen, setIsAccountMenuOpen] =
    useState(false)

  const params = new URLSearchParams(location.search)
  const selectedCategory = params.get('category') ?? ''
  const searchQuery = params.get('name') ?? ''

  // Clear the authenticated session.
  function handleLogout() {
    setIsAccountMenuOpen(false)
    logout()
    navigate('/', { replace: true })
  }

  // Preserve existing filters when changing categories.
  function getCategoryLink(category: string) {
    const nextParams = new URLSearchParams(location.search)

    if (category) {
      nextParams.set('category', category)
    } else {
      nextParams.delete('category')
    }

    const query = nextParams.toString()

    return query ? `/?${query}` : '/'
  }

  // Search events without discarding existing filters.
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const query = String(formData.get('search') ?? '').trim()

    const searchParams = new URLSearchParams(location.search)

    if (query) {
      searchParams.set('name', query)
    } else {
      searchParams.delete('name')
    }

    setIsAccountMenuOpen(false)

    navigate({
      pathname: '/',
      search: searchParams.toString(),
    })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">

      {/* Primary navigation */}
      <nav className="flex flex-wrap items-center gap-3 px-4 py-3 lg:gap-4 lg:px-10 lg:py-5">

        {/* Evently brand */}
        <Link
          to="/"
          onClick={() => setIsAccountMenuOpen(false)}
          className="shrink-0 text-3xl font-black tracking-[-2px] text-[#141414] lg:text-4xl lg:tracking-[-3px]"
        >
          evently<span className="text-[#7024F8]">.</span>
        </Link>

        {/* Default location */}
        <div className="flex min-w-0 items-center gap-2 lg:gap-3 lg:border-l lg:border-gray-200 lg:pl-6">
          <svg
            className="h-5 w-5 shrink-0 text-[#7024F8] lg:h-6 lg:w-6"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
          </svg>

          <div>
            <p className="whitespace-nowrap text-sm font-semibold text-[#141414] lg:text-base">
              New Delhi
            </p>

            <p className="text-xs text-gray-500 lg:text-sm">
              India
            </p>
          </div>
        </div>

        {/* Responsive event search */}
        <form
          onSubmit={handleSearch}
          className="order-last flex w-full overflow-hidden rounded-full border border-gray-300 lg:order-none lg:ml-auto lg:w-auto lg:min-w-0 lg:max-w-xl lg:flex-1"
        >
          {/* Hide the Events label on mobile. */}
          <span className="hidden items-center border-r border-gray-300 bg-[#F5F2FC] px-5 text-sm font-semibold text-[#7024F8] lg:flex">
            Events
          </span>

          <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
            <button
              type="submit"
              aria-label="Search events"
              className="shrink-0 cursor-pointer text-[#7024F8]"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="7.5" />
                <path d="m16 16 5 5" />
              </svg>
            </button>

            <input
              key={searchQuery}
              name="search"
              type="search"
              aria-label="Search events"
              defaultValue={searchQuery}
              placeholder="Search for events, concerts..."
              className="w-full min-w-0 py-3 text-base text-[#141414] outline-none placeholder:text-gray-500 lg:py-3.5"
            />
          </div>
        </form>

        {/* Authentication navigation */}
        {user ? (
          <div
            className="relative ml-auto flex shrink-0 items-center gap-3 lg:ml-0"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setIsAccountMenuOpen(false)
              }
            }}
          >
            {/* Display the username on desktop only. */}
            <div className="hidden min-w-0 lg:block">
              <p className="max-w-[150px] truncate text-sm font-semibold text-[#141414]">
                {user.name}
              </p>

              <p className="text-xs text-gray-500">
                {user.role === 'admin'
                  ? 'Administrator'
                  : 'My Account'}
              </p>
            </div>

            {/* Compact mobile profile button */}
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={isAccountMenuOpen}
              aria-controls="account-actions"
              onClick={() =>
                setIsAccountMenuOpen((previous) => !previous)
              }
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-gray-50 text-gray-800 lg:hidden"
            >
              <ProfileIcon />
            </button>

            {/* Mobile account dropdown and desktop logout */}
            <div
              id="account-actions"
              className={`${
                isAccountMenuOpen ? 'flex' : 'hidden'
              } absolute right-0 top-12 z-50 min-w-[150px] flex-col gap-2 rounded-xl border border-gray-200 bg-white p-2 shadow-xl lg:static lg:flex lg:min-w-0 lg:border-0 lg:p-0 lg:shadow-none`}
            >
              <Link
                to="/my-bookings"
                onClick={() => setIsAccountMenuOpen(false)}
                className="rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100 lg:hidden"
              >
                Booking History
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer rounded-lg px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 lg:rounded-full lg:border lg:border-gray-300 lg:px-5 lg:text-gray-800"
              >
                Logout
              </button>
            </div>
          </div>
        ) : (
          <Link
            to="/login"
            aria-label="Login"
            className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full border border-gray-300 text-[#141414] transition-colors hover:bg-gray-100 lg:ml-0 lg:h-auto lg:w-auto lg:px-6 lg:py-3"
          >
            <ProfileIcon />

            <span className="hidden font-semibold lg:inline">
              Login
            </span>
          </Link>
        )}
      </nav>

      {/* Horizontally scrollable category navigation */}
      <nav
        aria-label="Event categories"
        className="flex items-center gap-6 overflow-x-auto border-t border-gray-100 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:gap-8 lg:px-12"
      >
        {categories.map((category) => {
          const isActive =
            location.pathname === '/' &&
            selectedCategory === category.value

          return (
            <Link
              key={category.label}
              to={getCategoryLink(category.value)}
              onClick={() => setIsAccountMenuOpen(false)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative shrink-0 whitespace-nowrap py-3.5 text-sm font-semibold transition-colors lg:py-4 lg:text-base ${
                isActive
                  ? 'text-[#7024F8]'
                  : 'text-[#141414] hover:text-[#7024F8]'
              }`}
            >
              {category.label}

              {/* Thin active category underline */}
              {isActive && (
                <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#7024F8]" />
              )}
            </Link>
          )
        })}

        <Link
          to="/my-bookings"
          onClick={() => setIsAccountMenuOpen(false)}
          aria-current={
            location.pathname === '/my-bookings'
              ? 'page'
              : undefined
          }
          className={`relative shrink-0 whitespace-nowrap py-3.5 text-sm font-semibold lg:py-4 lg:text-base ${
            location.pathname === '/my-bookings'
              ? 'text-[#7024F8]'
              : 'text-[#141414] hover:text-[#7024F8]'
          }`}
        >
          My Bookings

          {location.pathname === '/my-bookings' && (
            <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#7024F8]" />
          )}
        </Link>

        {/* Admin-only navigation */}
        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="shrink-0 whitespace-nowrap py-3.5 text-sm font-semibold text-[#7024F8] hover:underline lg:py-4 lg:text-base"
          >
            Admin Dashboard
          </Link>
        )}
      </nav>
    </header>
  )
}

export default Navbar