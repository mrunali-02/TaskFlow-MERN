import { useEffect, useState } from 'react'
import axios from 'axios'
import { CheckCheck, ListChecks, Clock3, Loader, CircleCheck, CalendarDays,
  Search, Plus, Pencil, Trash2, ClipboardList, Flag } from 'lucide-react'
import { statuses, priorities, Select, TaskDialog } from './Controls'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 12000
})
const message = error => error.response?.data?.message || 'Could not reach TaskFlow. Check the API and try again.'
const icons = [ListChecks, Clock3, Loader, CircleCheck]
const dateText = date => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function Summary({ tasks, unavailable }) {
  return <section className="cards" aria-label="Task summary">
    {['Total tasks', ...statuses].map((label, index) => {
      const Icon = icons[index]
      const count = index ? tasks.filter(task => task.status === label).length : tasks.length
      return <article key={label} className={'tone' + index}>
        <span className="icon"><Icon size={23} /></span>
        <div>{label}<strong>{unavailable ? '–' : count}</strong></div>
      </article>
    })}
  </section>
}

function TaskRow({ task, open }) {
  return <div className="task grid">
    <div><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}</div>
    <span className={'priority ' + task.priority}><Flag size={14} fill="currentColor" />{task.priority}</span>
    <span className={'badge tone' + (statuses.indexOf(task.status) + 1)}>{task.status}</span>
    <span className="date"><CalendarDays size={16} />{dateText(new Date(task.dueDate + 'T00:00:00'))}</span>
    <div className="actions">
      <button aria-label={'Edit ' + task.title} onClick={() => open('Edit', task)}><Pencil /></button>
      <button aria-label={'Delete ' + task.title} onClick={() => open('Delete', task)}><Trash2 /></button>
    </div>
  </div>
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState('')
  const [status, setStatus] = useState('')
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      setTasks((await api.get('/tasks')).data)
    } catch (err) {
      setError(message(err))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  function open(action, task = {}) {
    setFormError('')
    setDialog({ action, task })
  }

  function resetFilters() {
    setQuery('')
    setStatus('')
    setPriority('')
  }

  async function submit(data) {
    setBusy(true)
    setFormError('')
    const id = dialog.task._id
    try {
      if (dialog.action === 'Delete') {
        await api.delete('/tasks/' + id)
        setTasks(tasks.filter(task => task._id !== id))
      } else if (id) {
        const result = await api.patch('/tasks/' + id, data)
        setTasks(tasks.map(task => task._id === id ? result.data : task))
      } else {
        const result = await api.post('/tasks', data)
        setTasks([result.data, ...tasks])
        resetFilters()
      }
      setDialog(null)
    } catch (err) {
      setFormError(message(err))
    } finally {
      setBusy(false)
    }
  }

  const visible = tasks.filter(task =>
    task.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!status || task.status === status) && (!priority || task.priority === priority))

  return <>
    <header><div className="wrap row">
      <div className="brand"><CheckCheck />TaskFlow</div>
      <span className="date"><CalendarDays size={17} />{dateText(new Date())}</span>
    </div></header>
    <main className="wrap">
      <div className="row intro">
        <div><h1>Dashboard</h1><p>Track your tasks and deadlines.</p></div>
        <button className="primary" disabled={loading || !!error} onClick={() => open('New')}><Plus />New task</button>
      </div>
      <Summary tasks={tasks} unavailable={loading || error} />
      <section className="panel">
        <div className="toolbar">
          <h2>My tasks</h2>
          <div className="search"><Search size={18} /><input type="search" aria-label="Search tasks"
            value={query} placeholder="Search by title…" onChange={e => setQuery(e.target.value)} /></div>
          <Select label="Filter status" all="statuses" options={statuses} value={status} onChange={e => setStatus(e.target.value)} />
          <Select label="Filter priority" all="priorities" options={priorities} value={priority} onChange={e => setPriority(e.target.value)} />
        </div>
        {loading ? <div className="empty" role="status">Loading tasks…</div>
          : error ? <div className="empty" role="alert">{error}<button onClick={load}>Retry</button></div>
          : visible.length ? <>
            <div className="grid headings"><span>Task</span><span>Priority</span><span>Status</span><span>Due date</span><span>Actions</span></div>
            {visible.map(task => <TaskRow key={task._id} task={task} open={open} />)}
          </> : <div className="empty">
            <ClipboardList size={42} />
            <h2>{tasks.length ? 'No matching tasks' : 'No tasks yet'}</h2>
            {tasks.length ? <button onClick={resetFilters}>Clear filters</button> : <p>Use New task to add your first task.</p>}
          </div>}
      </section>
    </main>
    {dialog && <TaskDialog {...dialog} close={() => setDialog(null)} submit={submit} busy={busy} error={formError} />}
  </>
}
