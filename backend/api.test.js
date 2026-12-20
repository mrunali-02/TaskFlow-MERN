import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { once } from 'node:events'
import app from './app.js'
import Task from './models/Task.js'

test('Task API with real MongoDB', async t => {
  const database = 'taskflow_test_' + new mongoose.Types.ObjectId()
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', {
    dbName: database, serverSelectionTimeoutMS: 5000
  })
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    try {
      if (mongoose.connection.name === database) await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  })
  await once(server, 'listening')
  async function request(method, path, status, body) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    })
    assert.equal(response.status, status)
    if (status !== 204) return response.json()
  }

  const data = { title: 'Review', dueDate: '2027-01-03' }
  await t.test('health', async () => assert.ok((await request('GET', 'health', 200)).connected))
  await t.test('reject invalid or missing input', async () => {
    for (const body of [{}, { title: 'A' }, { dueDate: data.dueDate }, { ...data, title: ' ' },
      { ...data, status: 'Done' }, { ...data, priority: 'Urgent' }, { ...data, title: 1 },
      { ...data, dueDate: '0000-01-01' }, { ...data, dueDate: '2027-02-30' }]) {
      await request('POST', 'tasks', 400, body)
    }
    const unsupported = await fetch('http://127.0.0.1:' + server.address().port + '/api/tasks', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=iso-8859-1' },
      body: JSON.stringify(data)
    })
    assert.equal(unsupported.status, 415)
    await request('GET', 'tasks/bad', 400)
    assert.equal(await Task.countDocuments(), 0)
  })
  await t.test('create, list, read, update and delete', async () => {
    const task = await request('POST', 'tasks', 201, data)
    const path = 'tasks/' + task._id
    assert.equal((await Task.findById(task._id)).status, 'Pending')
    assert.deepEqual(await request('GET', 'tasks', 200), [task])
    assert.deepEqual(await request('GET', path, 200), task)
    await request('PATCH', path, 400, { title: ' ' })
    await request('PATCH', path, 200, { status: 'Completed' })
    assert.equal((await Task.findById(task._id)).status, 'Completed')
    await request('DELETE', path, 204)
    await request('GET', path, 404)
    assert.equal(await Task.countDocuments(), 0)
  })
})
