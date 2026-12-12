import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'

const categories = [
  { label: 'All Events', value: '' },
  { label: 'Concerts', value: 'concert' },
  { label: 'Conferences', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
]

function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

// Clear the authenticated session and return to the homepage.
function handleLogout() {
  logout()
  navigate('/', { replace: true })
}

  const params = new URLSearchParams(location.search)
  const selectedCategory = params.get('category') ?? ''
  const searchQuery = params.get('name') ?? ''
// Update the category without discarding other active filters.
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
 function handleSearch(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  const formData = new FormData(event.currentTarget)
  const query = String(formData.get('search') ?? '').trim()

  // Preserve existing filters when updating the event name.
  const searchParams = new URLSearchParams(location.search)

  if (query) {
    searchParams.set('name', query)
  } else {
    searchParams.delete('name')
  }

  navigate({
    pathname: '/',
    search: searchParams.toString(),
  })
}

  return (
    <header className="sticky top-0 z-40 border-t-4 border-[#343746] bg-white">

      {/* Primary navigation */}
      <nav className="flex flex-wrap items-center gap-4 border-b border-gray-100 px-5 py-5 lg:px-10">

        {/* Brand */}
        <Link
          to="/"
          className="text-4xl font-black tracking-[-3px] text-[#141414]"
        >
          evently<span className="text-[#7024F8]">.</span>
        </Link>

        {/* Default location */}
        <div className="flex items-center gap-3 border-l border-gray-200 pl-6">
          <svg
            className="h-6 w-6 text-[#7024F8]"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
          </svg>

          <div>
            <p className="font-semibold text-[#141414]">
              New Delhi
            </p>

            <p className="text-sm text-gray-500">
              India
            </p>
          </div>
        </div>

        {/* Event search */}
        <form
          onSubmit={handleSearch}
          className="order-last flex w-full overflow-hidden rounded-full border border-gray-300 lg:order-none lg:ml-auto lg:max-w-xl"
        >
          <span className="flex items-center border-r border-gray-300 bg-[#F5F2FC] px-5 text-sm font-semibold text-[#7024F8]">
            Events
          </span>

          <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
            <button
              type="submit"
              aria-label="Search events"
              className="cursor-pointer text-[#7024F8]"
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
              className="w-full min-w-0 py-3.5 text-[#141414] outline-none placeholder:text-gray-500"
            />
          </div>
        </form>

        {/* Login navigation */}
        {/* Display navigation controls based on authentication state. */}
{user ? (
  <div className="ml-auto flex items-center gap-3 lg:ml-0">
    <div className="min-w-0">
      <p className="max-w-[150px] truncate text-sm font-semibold text-[#141414]">
        {user.name}
      </p>

      <p className="text-xs text-gray-500">
        {user.role === 'admin' ? 'Administrator' : 'My Account'}
      </p>
    </div>

    <button
      type="button"
      onClick={handleLogout}
      className="cursor-pointer rounded-full border border-gray-300 px-5 py-3 text-sm font-semibold transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
    >
      Logout
    </button>
  </div>
) : (
  <Link
    to="/login"
    className="ml-auto flex items-center gap-2 rounded-full border border-gray-300 px-6 py-3 font-semibold text-[#141414] transition-colors hover:bg-gray-100 lg:ml-0"
  >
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

    Login
  </Link>
)}
      </nav>

      {/* Category navigation */}
      <nav
        aria-label="Event categories"
        className="flex items-center gap-8 overflow-x-auto border-b border-gray-200 px-5 lg:px-12"
      >
        {categories.map((category) => {
          const isActive =
            location.pathname === '/' &&
            selectedCategory === category.value

          return (
           <Link
  key={category.label}
  to={getCategoryLink(category.value)}
  aria-current={isActive ? 'page' : undefined}
  className={`relative shrink-0 py-4 font-semibold transition-colors ${
    isActive
      ? 'text-[#7024F8]'
      : 'text-[#141414] hover:text-[#7024F8]'
  }`}
>
  {category.label}

  {isActive && (
    <span className="absolute inset-x-0 bottom-0 h-1 rounded-t-full bg-[#7024F8]" />
  )}
</Link>
          )
        })}

        <Link
          to="/my-bookings"
          className="shrink-0 py-4 font-semibold text-[#141414] hover:text-[#7024F8]"
        >
          My Bookings
        </Link>
        {/* Show administrative navigation only to administrators. */}
{user?.role === 'admin' && (
  <Link
    to="/admin"
    className="shrink-0 py-4 font-semibold text-[#7024F8] hover:underline"
  >
    Admin Dashboard
  </Link>
)}
      </nav>
    </header>
  )
}

export default Navbar