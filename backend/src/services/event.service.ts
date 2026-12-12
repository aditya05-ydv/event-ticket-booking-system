import { Event } from '../models/Event.js'
import type { CreateEventInput } from '../validators/event.validator.js'

export async function createEvent(input: CreateEventInput) {
  await Event.init()

  return Event.create(input)
}