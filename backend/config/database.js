import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true })

export function connectDatabase() {
  return mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
}
