import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import { User } from '../models/User.js'

async function promoteAdmin(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase()

  if (!email) {
    throw new Error('Please provide a registered email address')
  }

  await connectDatabase()

  // Promote an existing registered user without exposing a public admin API.
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: 'admin' } },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user) {
    throw new Error('Registered user not found')
  }

  console.log('User successfully promoted to admin')
}

// Close the database connection after the operation completes.
promoteAdmin()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error ? error.message : 'Admin promotion failed',
    )
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })