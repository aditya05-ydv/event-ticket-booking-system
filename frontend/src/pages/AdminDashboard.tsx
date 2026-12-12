function AdminDashboard() {
  return (
    <main className="min-h-screen bg-gray-50 px-6 py-8">
      <section className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#7024F8]">
              Admin Dashboard
            </p>

            <h1 className="mt-1 text-3xl font-bold text-[#141414]">
              Manage Events
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Create, update and manage your events.
            </p>
          </div>

          {/* Enable event creation after form implementation. */}
          <button
            type="button"
            disabled
            className="rounded-xl bg-[#7024F8] px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            + Create Event
          </button>
        </div>
      </section>
    </main>
  )
}

export default AdminDashboard