// Turns "2026-11-05" into "5 Nov 2026"
import { formatDate } from '../lib/formatDate'

// A "display only" component: it shows the list it's given and doesn't fetch
// or change any data itself. It receives the applications to show, whether
// they're still loading, any error message, and two functions from the parent
// page to call when the user clicks Edit or Delete.
export default function ApplicationList({
  applications,
  loading,
  error,
  onDelete,
  onEdit,
}) {
  // Handle the "not a normal list" cases first. Returning early means
  // the list below only runs when there is something to show.
  if (loading) return <p>Loading…</p>
  if (error) return <p role="alert">Error: {error}</p>
  if (applications.length === 0) return <p>No applications to show.</p>

  return (
    <ul>
      {/* Creates one list item for each application. The "key" is a unique id
          that lets React keep track of which item is which when the list changes. */}
      {applications.map((app) => (
        <li key={app.id}>
          <strong>{app.company}</strong> — {app.role} ({app.status})
          {/* The dates are optional, so each only appears if one was entered */}
          {app.deadline && <span> · Deadline: {formatDate(app.deadline)}</span>}
          {app.date_applied && (
            <span> · Applied: {formatDate(app.date_applied)}</span>
          )}{' '}
          {/* The parent is told which application was clicked, and does the actual work */}
          {/* aria-label gives screen readers a name that says which application
              each button is for, instead of a row of identical "Edit"/"Delete" */}
          <button
            onClick={() => onEdit(app)}
            aria-label={`Edit ${app.company} ${app.role}`}
          >
            Edit
          </button>{' '}
          <button
            className="danger"
            onClick={() => onDelete(app.id)}
            aria-label={`Delete ${app.company} ${app.role}`}
          >
            Delete
          </button>
          {/* Notes are optional too, and go on their own line underneath */}
          {app.notes && <p className="notes">{app.notes}</p>}
        </li>
      ))}
    </ul>
  )
}
