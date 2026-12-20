import mongoose from 'mongoose'
import Task from '../models/Task.js'

export async function list(req, res) {
  res.json(await Task.find().sort({ createdAt: -1 }))
}

export async function loadTask(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Invalid task ID.' })
  }
  req.task = await Task.findById(req.params.id)
  if (!req.task) return res.status(404).json({ message: 'Task not found.' })
  next()
}

export async function save(req, res) {
  const fields = ['title', 'description', 'priority', 'status', 'dueDate']
  const body = req.body
  if (!body || Array.isArray(body) || !Object.keys(body).length ||
      Object.entries(body).some(([key, value]) => !fields.includes(key) || typeof value !== 'string')) {
    return res.status(400).json({ message: 'Provide task fields as strings.' })
  }
  const task = req.task || new Task()
  task.set(body)
  await task.save()
  res.status(req.task ? 200 : 201).json(task)
}

export async function remove(req, res) {
  await req.task.deleteOne()
  res.sendStatus(204)
}
