import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { featuredCategories } from '../data/eventImages'

function FeaturedCarousel() {
  // Identify the active category from the URL.
  const [searchParams] = useSearchParams()
  const selectedCategory = searchParams.get('category')

  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  const totalSlides = featuredCategories.length

  const selectedSlide = featuredCategories.find(
    (item) => item.category === selectedCategory,
  )

  // Display a fixed banner on individual category pages.
  const activeSlide =
    selectedSlide ?? featuredCategories[activeIndex]

  const isCategoryPage = Boolean(selectedSlide)

  // Automatically rotate banners only on the All Events homepage.
  useEffect(() => {
    if (isCategoryPage || isPaused || isHovered) return

    const timer = window.setInterval(() => {
      setActiveIndex((previous) => (previous + 1) % totalSlides)
    }, 5000)

    return () => window.clearInterval(timer)
  }, [isPaused, isHovered, totalSlides, isCategoryPage])

  function handlePrevious() {
    setActiveIndex(
      (previous) => (previous - 1 + totalSlides) % totalSlides,
    )
  }

  function handleNext() {
    setActiveIndex((previous) => (previous + 1) % totalSlides)
  }

  const categoryLabels = {
    concert: 'Concerts',
    conference: 'Conferences',
    sports: 'Sports',
    theatre: 'Theatre',
  }

  return (
    <section
      aria-label="Featured experiences"
      aria-roledescription={isCategoryPage ? undefined : 'carousel'}
      className="relative mb-10"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Featured promotional banner */}
      <div className="relative isolate min-h-[420px] overflow-hidden rounded-3xl bg-[#171225] md:min-h-[460px]">

        {/* Category image with a fallback background */}
        <img
          key={activeSlide.image}
          src={activeSlide.image}
          alt={`${activeSlide.category} experience`}
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />

        {/* Maintain readable text over photographs. */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />

        <div className="relative z-10 flex min-h-[420px] max-w-2xl flex-col justify-center px-8 py-12 text-white md:min-h-[460px] md:px-20">

          <span className="mb-5 w-fit rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest backdrop-blur-md">
            {isCategoryPage
              ? categoryLabels[activeSlide.category]
              : 'Discover Experiences'}
          </span>

          <h2 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {activeSlide.title}
          </h2>

          <p className="mt-5 max-w-md text-base leading-relaxed text-gray-200 md:text-lg">
            {activeSlide.description}
          </p>

          {/* Display category navigation on the homepage only. */}
          {!isCategoryPage && (
            <Link
              to={`/?category=${activeSlide.category}`}
              className="mt-8 w-fit rounded-full bg-white px-8 py-4 font-bold text-gray-900 transition-colors hover:bg-purple-100"
            >
              Explore {categoryLabels[activeSlide.category]}

              <span aria-hidden="true" className="ml-3">
                →
              </span>
            </Link>
          )}
        </div>

        {/* Carousel navigation is available only on All Events. */}
        {!isCategoryPage && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={handlePrevious}
              className="absolute left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-xl text-gray-900 shadow-lg transition-colors hover:bg-white md:left-4 md:h-11 md:w-11"
            >
              ‹
            </button>

            <button
              type="button"
              aria-label="Next slide"
              onClick={handleNext}
              className="absolute right-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-xl text-gray-900 shadow-lg transition-colors hover:bg-white md:right-4 md:h-11 md:w-11"
            >
              ›
            </button>

            <div className="absolute bottom-5 right-5 z-20 rounded-full bg-black/40 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md">
              {activeIndex + 1} / {totalSlides}
            </div>
          </>
        )}
      </div>

      {/* Hide slide indicators and playback controls on category pages. */}
      {!isCategoryPage && (
        <div className="mt-5 flex items-center justify-center gap-3">
          {featuredCategories.map((slide, index) => (
            <button
              key={slide.category}
              type="button"
              aria-label={`Show ${slide.category} slide`}
              aria-current={
                index === activeIndex ? 'true' : undefined
              }
              onClick={() => setActiveIndex(index)}
              className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 ${
                index === activeIndex
                  ? 'w-8 bg-[#7024F8]'
                  : 'w-2.5 bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}

          <button
            type="button"
            aria-label={
              isPaused ? 'Play carousel' : 'Pause carousel'
            }
            onClick={() => setIsPaused((previous) => !previous)}
            className="ml-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-xs text-gray-600 hover:bg-gray-100"
          >
            {isPaused ? '▶' : 'Ⅱ'}
          </button>
        </div>
      )}
    </section>
  )
}

export default FeaturedCarousel