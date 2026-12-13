import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const categories = [
  { label: 'Concerts', value: 'concert' },
  { label: 'Conferences', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
]

function Footer() {
  const { user } = useAuth()

  return (
    <footer className="mt-16 bg-[#171225] text-white">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10">

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand information */}
          <div className="sm:col-span-2">
            <Link
              to="/"
              className="text-4xl font-black tracking-[-3px]"
            >
              evently<span className="text-[#A78BFA]">.</span>
            </Link>

            <p className="mt-4 font-semibold">
              Discover experiences. Create memories.
            </p>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-gray-400">
              Explore exciting concerts, inspiring conferences,
              thrilling sports and unforgettable theatre experiences.
              Discover and book your next event with Evently.
            </p>
          </div>

          {/* Event category navigation */}
          <div>
            <h2 className="mb-5 font-bold">
              Explore Events
            </h2>

            <ul className="space-y-3 text-sm text-gray-400">
              {categories.map((category) => (
                <li key={category.value}>
                  <Link
                    to={`/?category=${category.value}`}
                    className="transition-colors hover:text-white"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account and application navigation */}
          <div>
            <h2 className="mb-5 font-bold">
              Quick Links
            </h2>

            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/" className="hover:text-white">
                  All Events
                </Link>
              </li>

              <li>
                <Link
                  to="/my-bookings"
                  className="hover:text-white"
                >
                  My Bookings
                </Link>
              </li>

              {!user && (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="hover:text-white"
                    >
                      Login
                    </Link>
                  </li>

                  <li>
                    <Link
                      to="/register"
                      className="hover:text-white"
                    >
                      Create Account
                    </Link>
                  </li>
                </>
              )}

              {user?.role === 'admin' && (
                <li>
                  <Link
                    to="/admin"
                    className="hover:text-white"
                  >
                    Admin Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Footer copyright and project information */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-gray-400 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} Evently. All rights reserved.
          </p>

          <p>
            Developed for the Incubyte Software Craftsperson Assessment.
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer