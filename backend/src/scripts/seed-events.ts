import 'dotenv/config'
import mongoose from 'mongoose'

import { connectDatabase } from '../config/database.js'
import { Event } from '../models/Event.js'

type EventCategory =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'

interface DemoEvent {
  name: string
  venue: string
  category: EventCategory
  ticketPrice: number
  seatsAvailable: number
}

const demoEvents: DemoEvent[] = [
  // Concerts
  {
    name: 'Neon Nights Music Festival',
    venue: 'Jawaharlal Nehru Stadium, New Delhi',
    category: 'concert',
    ticketPrice: 1499,
    seatsAvailable: 250,
  },
  {
    name: 'Acoustic Evening',
    venue: 'Saket, New Delhi',
    category: 'concert',
    ticketPrice: 799,
    seatsAvailable: 120,
  },
  {
    name: 'The Indie Music Experience',
    venue: 'Cyber Hub, Gurugram',
    category: 'concert',
    ticketPrice: 999,
    seatsAvailable: 180,
  },
  {
    name: 'Electric Beats Festival',
    venue: 'Sector 29, Gurugram',
    category: 'concert',
    ticketPrice: 1999,
    seatsAvailable: 300,
  },
  {
    name: 'Strings Under the Stars',
    venue: 'Lodhi Road, New Delhi',
    category: 'concert',
    ticketPrice: 599,
    seatsAvailable: 100,
  },

  // Conferences
  {
    name: 'Future of Artificial Intelligence',
    venue: 'India Habitat Centre, New Delhi',
    category: 'conference',
    ticketPrice: 1299,
    seatsAvailable: 200,
  },
  {
    name: 'Startup Innovation Summit',
    venue: 'Pragati Maidan, New Delhi',
    category: 'conference',
    ticketPrice: 999,
    seatsAvailable: 350,
  },
  {
    name: 'Full Stack Developer Conference',
    venue: 'Sector 62, Noida',
    category: 'conference',
    ticketPrice: 499,
    seatsAvailable: 150,
  },
  {
    name: 'Digital Transformation Forum',
    venue: 'Aerocity, New Delhi',
    category: 'conference',
    ticketPrice: 1499,
    seatsAvailable: 180,
  },
  {
    name: 'Design and Technology Meetup',
    venue: 'Connaught Place, New Delhi',
    category: 'conference',
    ticketPrice: 299,
    seatsAvailable: 80,
  },

  // Sports
  {
    name: 'Badminton Championship Season 1',
    venue: 'Sector 64, Gurugram',
    category: 'sports',
    ticketPrice: 499,
    seatsAvailable: 100,
  },
  {
    name: 'Delhi Football League',
    venue: 'Ambedkar Stadium, New Delhi',
    category: 'sports',
    ticketPrice: 699,
    seatsAvailable: 400,
  },
  {
    name: 'Weekend Cricket Championship',
    venue: 'Dwarka, New Delhi',
    category: 'sports',
    ticketPrice: 599,
    seatsAvailable: 150,
  },
  {
    name: 'City Basketball Tournament',
    venue: 'Thyagaraj Sports Complex, New Delhi',
    category: 'sports',
    ticketPrice: 399,
    seatsAvailable: 200,
  },
  {
    name: 'Delhi Fitness and Running Festival',
    venue: 'Nehru Park, New Delhi',
    category: 'sports',
    ticketPrice: 299,
    seatsAvailable: 500,
  },

  // Theatre
  {
    name: 'The Midnight Story',
    venue: 'Mandi House, New Delhi',
    category: 'theatre',
    ticketPrice: 799,
    seatsAvailable: 120,
  },
  {
    name: 'Laugh Out Loud',
    venue: 'Hauz Khas, New Delhi',
    category: 'theatre',
    ticketPrice: 499,
    seatsAvailable: 100,
  },
  {
    name: 'Shadows of the City',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'theatre',
    ticketPrice: 999,
    seatsAvailable: 200,
  },
  {
    name: 'An Evening of Stories',
    venue: 'India Habitat Centre, New Delhi',
    category: 'theatre',
    ticketPrice: 399,
    seatsAvailable: 80,
  },
  {
    name: 'The Last Act',
    venue: 'Sri Ram Centre, New Delhi',
    category: 'theatre',
    ticketPrice: 699,
    seatsAvailable: 150,
  },
]

async function seedEvents() {
  try {
    await connectDatabase()

    await Event.init()

    let inserted = 0
    let skipped = 0

    for (const [index, event] of demoEvents.entries()) {
      const eventCode = `DEMO-${event.category.toUpperCase()}-${index + 1}`

      // Schedule demonstration events in the future.
      const date = new Date()

      date.setDate(date.getDate() + 7 + index)
      date.setHours(18, 0, 0, 0)

      // Preserve existing events and their current seat availability.
      const result = await Event.updateOne(
        { eventCode },
        {
          $setOnInsert: {
            ...event,
            eventCode,
            date,
          },
        },
        {
          upsert: true,
          runValidators: true,
        },
      )

      if (result.upsertedCount > 0) {
        inserted++
      } else {
        skipped++
      }
    }

    console.log('Demo event seeding completed.')
    console.log(`Events inserted: ${inserted}`)
    console.log(`Existing events skipped: ${skipped}`)
  } catch (error) {
    console.error('Failed to seed demo events:', error)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

void seedEvents()