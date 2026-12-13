import { Link, useSearchParams } from 'react-router-dom'

const categories = [
  {
    name: 'Concerts',
    value: 'concert',
    icon: '🎵',
    description: 'Feel the music',
    background: 'from-purple-50 to-purple-200',
    shadow: 'hover:shadow-purple-200',
  },
  {
    name: 'Conferences',
    value: 'conference',
    icon: '🎙️',
    description: 'Connect and grow',
    background: 'from-sky-50 to-sky-200',
    shadow: 'hover:shadow-sky-200',
  },
  {
    name: 'Sports',
    value: 'sports',
    icon: '🏆',
    description: 'Live the excitement',
    background: 'from-amber-50 to-amber-200',
    shadow: 'hover:shadow-amber-200',
  },
  {
    name: 'Theatre',
    value: 'theatre',
    icon: '🎭',
    description: 'Beyond the stage',
    background: 'from-rose-50 to-rose-200',
    shadow: 'hover:shadow-rose-200',
  },
]

function CategoryCards() {
  const [searchParams] = useSearchParams()

  // Preserve existing filters when selecting a category.
  function getCategoryLink(category: string) {
    const params = new URLSearchParams(searchParams)

    params.set('category', category)

    return `/?${params.toString()}`
  }

  return (
    <section
      aria-label="Explore event categories"
      className="mb-12"
    >
      <div className="mb-6">
        <p className="text-sm text-gray-500">
          Find experiences that match your interests.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:gap-6">
        {categories.map((category) => {
          const isActive =
            searchParams.get('category') === category.value

          return (
            <Link
              key={category.value}
              to={getCategoryLink(category.value)}
              aria-label={`Browse ${category.name}`}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex min-h-48 flex-col items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-b p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg md:min-h-60 ${category.background} ${category.shadow} ${
                isActive
                  ? 'border-purple-600 ring-2 ring-purple-300'
                  : 'border-gray-200'
              }`}
            >
              <h2 className="text-lg font-bold text-gray-900 md:text-xl">
                {category.name}
              </h2>

              <div
                aria-hidden="true"
                className="my-5 text-6xl drop-shadow-xl transition-transform duration-300 group-hover:scale-110 md:text-7xl"
              >
                {category.icon}
              </div>

              <p className="text-xs font-medium text-gray-600 md:text-sm">
                {category.description}
              </p>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default CategoryCards