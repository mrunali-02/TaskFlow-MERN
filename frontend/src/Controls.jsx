import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export const statuses = ['Pending', 'In Progress', 'Completed']
export const priorities = ['Low', 'Medium', 'High']

export function Select({ label, options, all, ...props }) {
  return <select aria-label={label} {...props}>
    {all && <option value="">All {all}</option>}
    {options.map(option => <option key={option}>{option}</option>)}
  </select>
}

export function TaskDialog({ action, task, close, submit, busy, error }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  const deleting = action === 'Delete'
  function handleSubmit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    submit(data)
  }

  return <dialog ref={ref} aria-labelledby="heading" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <form onSubmit={handleSubmit}>
      <div className="row">
        <h2 id="heading">{action} task</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={close}><X /></button>
      </div>
      {deleting ? <p>Delete “{task.title}”? This cannot be undone.</p> : <>
        <label>Title<input name="title" required pattern=".*\S.*" maxLength={120}
          defaultValue={task.title} placeholder="What needs doing?" /></label>
        <label>Description<textarea name="description" rows={4} maxLength={2000}
          defaultValue={task.description} placeholder="Add details (optional)" /></label>
        <div className="pair">
          <label>Priority<Select name="priority" label="Priority" options={priorities}
            defaultValue={task.priority || 'Medium'} /></label>
          <label>Status<Select name="status" label="Status" options={statuses}
            defaultValue={task.status} /></label>
        </div>
        <label>Due date<input type="date" name="dueDate" required max="9999-12-31" defaultValue={task.dueDate} /></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy} className={deleting ? 'danger' : 'primary'}>
          {busy ? 'Please wait…' : deleting ? 'Delete' : action === 'Edit' ? 'Save changes' : 'Create task'}
        </button>
      </footer>
    </form>
  </dialog>
}
