import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link to="/" className="text-2xl font-bold text-indigo-600">
          Evently
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/" className="text-slate-600 hover:text-indigo-600">
            Explore Events
          </Link>

          <Link to="/login" className="text-slate-600 hover:text-indigo-600">
            Login
          </Link>

          <Link
            to="/register"
            className="rounded-lg bg-indigo-600 px-5 py-2 text-white transition-colors hover:bg-indigo-700"
          >
            Sign Up
          </Link>
        </div>
      </nav>
    </header>
  )
}

export default Navbar