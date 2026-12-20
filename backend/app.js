import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import tasks from './routes/tasks.js'

const app = express()
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '32kb' }))
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({ connected })
})
app.use('/api/tasks', tasks)
app.use((req, res) => res.status(404).json({ message: 'Endpoint not found.' }))

app.use((error, req, res, next) => {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map(e => e.message).join(' ')
    return res.status(400).json({ message })
  }
  if (error.status === 413) return res.status(413).json({ message: 'Request too large.' })
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported request encoding.' })
  if (error.status === 400) return res.status(400).json({ message: 'Invalid JSON.' })
  console.error('Request failed:', error.name)
  res.status(500).json({ message: 'Server error. Please try again.' })
})

export default app
