// Lets this form remember what the user has typed
import { useState } from 'react'
import { createApplication, updateApplication } from '../lib/applicationsApi'
// The list of allowed statuses, kept in one place
import { STATUSES, DEFAULT_STATUS } from '../constants'
import { friendlyError } from '../lib/errors'

// A form used for both adding a new application and editing an existing one.
// It receives: the application being edited (empty when adding a new one),
// and two functions from the parent page to call when the user saves or cancels.
export default function ApplicationForm({ editingApp, onSaved, onCancel }) {
  // What the form remembers. When editing, each box starts filled with the
  // existing value; when adding, it starts empty ("??" means "or else use this").
  const [company, setCompany] = useState(editingApp?.company ?? '')
  const [role, setRole] = useState(editingApp?.role ?? '')
  const [status, setStatus] = useState(editingApp?.status ?? DEFAULT_STATUS)
  const [deadline, setDeadline] = useState(editingApp?.deadline ?? '')
  const [dateApplied, setDateApplied] = useState(editingApp?.date_applied ?? '')
  const [notes, setNotes] = useState(editingApp?.notes ?? '')
  // A message to show if saving fails, and whether we're waiting for a reply
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Runs when the user presses the save button
  async function handleSubmit(e) {
    e.preventDefault() // stops the browser from refreshing the page
    setError(null)

    // .trim() removes spaces (and tabs and new lines) from both ends, so
    // "  Acme " is saved as "Acme"
    const trimmedCompany = company.trim()
    const trimmedRole = role.trim()
    const trimmedNotes = notes.trim()

    // "required" stops an empty box, but not one with only spaces in it.
    // Catch that here with a clear message; the database would reject it too.
    if (!trimmedCompany || !trimmedRole) {
      setError("Company and role can't be blank.")
      return
    }

    setSaving(true)

    // Gather everything typed into one object, matching the database column names.
    // Empty optional boxes are sent as null ("no value") because the database
    // would reject an empty piece of text in a date column.
    const fields = {
      company: trimmedCompany,
      role: trimmedRole,
      status,
      deadline: deadline || null,
      date_applied: dateApplied || null,
      notes: trimmedNotes || null,
    }

    // If we're editing, update the one row with this application's id.
    // Otherwise, add a brand new row.
    // try/catch also handles the request crashing, not just returning an error;
    // "finally" always runs, so the button can't stay stuck on "Saving…"
    let result
    try {
      result = editingApp
        ? await updateApplication(editingApp.id, fields)
        : await createApplication(fields)
    } catch (err) {
      result = { error: err }
    } finally {
      setSaving(false)
    }
    const { error } = result

    // If the database reported a problem, show it and stop here
    if (error) {
      setError(friendlyError(error))
      return
    }

    // Success: tell the parent page. It refreshes the list and gives this form
    // a new "key", which makes React build a fresh, empty form in its place,
    // so there's no need to empty each box one by one here.
    onSaved()
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{editingApp ? 'Edit application' : 'Add application'}</h2>

      <div>
        <label htmlFor="app-company">Company </label>
        {/* "required" stops the form being submitted while this is empty */}
        <input
          id="app-company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          required
          maxLength={200}
        />
      </div>

      <div>
        <label htmlFor="app-role">Role </label>
        <input
          id="app-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
          maxLength={200}
        />
      </div>

      <div>
        <label htmlFor="app-status">Status </label>
        {/* One dropdown option is created for each status in the list */}
        <select
          id="app-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="app-deadline">Deadline </label>
        <input
          id="app-deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="app-date-applied">Date applied </label>
        <input
          id="app-date-applied"
          type="date"
          value={dateApplied}
          onChange={(e) => setDateApplied(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="app-notes">Notes </label>
        <textarea
          id="app-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={5000}
        />
      </div>

      {error && <p role="alert">Error: {error}</p>}

      {/* Disabled while saving, so the user can't click twice */}
      <button type="submit" disabled={saving}>
        {saving ? 'Saving…' : editingApp ? 'Save changes' : 'Add application'}
      </button>
      {/* Cancel only makes sense when editing, so it's hidden when adding */}
      {editingApp && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  )
}
