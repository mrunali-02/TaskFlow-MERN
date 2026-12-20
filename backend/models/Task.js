import mongoose from 'mongoose'

// Keep calendar dates independent of the browser's time zone.
function validDate(value) {
  // HTML date inputs accept only positive years.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value)
  return !isNaN(date) && date.toISOString().startsWith(value)
}

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  priority: { type: String, required: true, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status: { type: String, required: true, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
  dueDate: { type: String, required: true, validate: [validDate, 'Enter a valid due date (YYYY-MM-DD).'] }
}, { timestamps: true, versionKey: false })

export default mongoose.model('Task', schema)
