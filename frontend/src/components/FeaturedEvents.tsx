import { useRef } from 'react'
import { Link } from 'react-router-dom'

import {
  categoryGallery,
  featuredCategories,
  getEventImage,
} from '../data/eventImages'

import type { EventCategory } from '../data/eventImages'

interface FeaturedEvent {
  _id: string
  name: string
  venue: string
  category: EventCategory
  date: string
  ticketPrice: number
  seatsAvailable: number
}

interface FeaturedEventsProps {
  events: FeaturedEvent[]
  category?: string
  showPromotions?: boolean
  onEventSelect?: (eventId: string) => void
}

const categoryTitles: Record<EventCategory, string> = {
  concert: 'Concerts',
  conference: 'Conferences',
  sports: 'Sports',
  theatre: 'Theatre',
}

function FeaturedEvents({
  events,
  category,
  showPromotions = false,
  onEventSelect,
}: FeaturedEventsProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const selectedCategory = featuredCategories.find(
    (item) => item.category === category,
  )

  const featuredEvents = events
    .filter((event) => event.seatsAvailable > 0)
    .slice(0, 5)

  // Show category illustrations without exposing protected event data.
  const promotionalCards = selectedCategory
    ? categoryGallery[selectedCategory.category].map(
        (image, index) => ({
          id: `${selectedCategory.category}-${index}`,
          category: selectedCategory.category,
          image,
          title: categoryTitles[selectedCategory.category],
        }),
      )
    : featuredCategories.map((item) => ({
        id: item.category,
        category: item.category,
        image: item.image,
        title: categoryTitles[item.category],
      }))

  function scrollEvents(direction: 'left' | 'right') {
    const container = scrollRef.current

    if (!container) return

    container.scrollBy({
      left:
        direction === 'left'
          ? -container.clientWidth * 0.8
          : container.clientWidth * 0.8,
      behavior: 'smooth',
    })
  }

  // Open the details modal for the selected event.
function openEvent(eventId: string) {
  onEventSelect?.(eventId)
}

  if (!showPromotions && featuredEvents.length === 0) {
    return null
  }

  return (
    <section
      aria-label="Featured events"
      className="mb-12"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
            {selectedCategory
              ? `Featured ${categoryTitles[selectedCategory.category]}`
              : 'Featured Experiences'}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {showPromotions
              ? 'Explore experiences and sign in to discover upcoming events.'
              : 'Discover upcoming experiences worth attending.'}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label="Scroll featured events left"
            onClick={() => scrollEvents('left')}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-xl shadow-sm hover:bg-gray-100"
          >
            ‹
          </button>

          <button
            type="button"
            aria-label="Scroll featured events right"
            onClick={() => scrollEvents('right')}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-xl shadow-sm hover:bg-gray-100"
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Promotional gallery for unauthenticated visitors. */}
        {showPromotions &&
          promotionalCards.map((card) => (
            <Link
              key={card.id}
              to={
                selectedCategory
                  ? '/login'
                  : `/?category=${card.category}`
              }
              className="group w-[200px] shrink-0 snap-start sm:w-[240px] lg:w-[270px]"
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#241639]">
                <img
                  src={card.image}
                  alt={`${card.title} illustration`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="text-xs font-semibold uppercase tracking-widest text-purple-200">
                    Evently Experiences
                  </p>

                  <h3 className="mt-2 text-2xl font-bold">
                    {card.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-200">
                    {selectedCategory
                      ? 'Sign in to discover events →'
                      : 'Explore category →'}
                  </p>
                </div>
              </div>
            </Link>
          ))}

        {/* Actual upcoming events retrieved from the backend. */}
        {!showPromotions &&
          featuredEvents.map((event) => (
            <button
              key={event._id}
              type="button"
              onClick={() => openEvent(event._id)}
              aria-label={`View featured event ${event.name}`}
              className="group w-[200px] shrink-0 cursor-pointer snap-start text-left sm:w-[240px] lg:w-[270px]"
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#241639]">
                <img
                  src={getEventImage(event.category, event._id)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(error) => {
                    error.currentTarget.style.display = 'none'
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/10" />

                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold capitalize text-gray-800">
                  {event.category}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="text-xs font-medium uppercase tracking-widest text-purple-200">
                    Evently Experiences
                  </p>

                  <h3 className="mt-2 text-2xl font-bold">
                    {event.name}
                  </h3>
                </div>
              </div>

              <p className="mt-3 truncate text-sm text-gray-500">
                📍 {event.venue}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {new Date(event.date).toLocaleString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>

              <p className="mt-2 font-bold text-[#7024F8]">
                ₹{event.ticketPrice.toLocaleString('en-IN')} per ticket
              </p>
            </button>
          ))}
      </div>
    </section>
  )
}

export default FeaturedEvents