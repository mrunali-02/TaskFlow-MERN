import { connectDatabase } from './config/database.js'
import app from './app.js'

const port = process.env.PORT || 5000
try {
  await connectDatabase()
  app.listen(port, '127.0.0.1', () => console.log('TaskFlow API on port', port))
} catch {
  console.error('Cannot connect to MongoDB. Check MONGODB_URI and database availability.')
  process.exit(1)
}
