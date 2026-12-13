// Category-based promotional imagery sourced from Pexels.
// Images are illustrative and do not represent specific booked events.

export type EventCategory =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'

export const eventImages: Record<EventCategory, string> = {
  concert:
    'https://images.pexels.com/photos/1179581/pexels-photo-1179581.jpeg?auto=compress&dpr=1&h=750&w=1260',

  conference:
    'https://images.pexels.com/photos/29284294/pexels-photo-29284294/free-photo-of-energetic-speaker-presenting-at-a-conference.jpeg?auto=compress&dpr=1&h=750&w=1260',

  sports:
    'https://images.pexels.com/photos/31160095/pexels-photo-31160095/free-photo-of-exciting-night-football-match-in-a-packed-stadium.jpeg?auto=compress&dpr=1&h=750&w=1260',

  theatre:
    'https://images.pexels.com/photos/29858812/pexels-photo-29858812/free-photo-of-dimly-lit-theater-stage-with-red-curtains.jpeg?auto=compress&dpr=1&h=750&w=1260',
}

export const featuredCategories = [
  {
    category: 'concert',
    title: 'Feel the Music',
    description: 'Experience unforgettable live performances.',
    image: eventImages.concert,
  },
  {
    category: 'conference',
    title: 'Connect. Learn. Grow.',
    description: 'Discover new ideas and inspiring conversations.',
    image: eventImages.conference,
  },
  {
    category: 'sports',
    title: 'Live the Game',
    description: 'Experience the excitement of live sports.',
    image: eventImages.sports,
  },
  {
    category: 'theatre',
    title: 'Beyond the Stage',
    description: 'Discover captivating stories and performances.',
    image: eventImages.theatre,
  },
] as const
// Provide multiple illustrative photographs for each event category.
const photoUrl = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`

export const categoryGallery: Record<EventCategory, string[]> = {
  concert: [
    eventImages.concert,
    photoUrl(1105666),
    photoUrl(1763075),
    photoUrl(1190297),
    photoUrl(1540406),
  ],

  conference: [
    eventImages.conference,
    photoUrl(2608517),
    photoUrl(2774556),
    photoUrl(2833037),
    photoUrl(3184291),
  ],

  sports: [
    eventImages.sports,
    photoUrl(274506),
    photoUrl(163452),
    photoUrl(209977),
    photoUrl(3621104),
  ],

  theatre: [
    eventImages.theatre,
    photoUrl(713149),
    photoUrl(167636),
    photoUrl(109669),
    photoUrl(689976),
  ],
}

// Assign a consistent image using the event's unique ID.
export function getEventImage(
  category: EventCategory,
  eventId: string,
): string {
  const images = categoryGallery[category]

  let hash = 0

  for (const character of eventId) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }

  return images[hash % images.length]
}