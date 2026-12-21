// useState remembers values; useEffect runs code at set moments, like when the page first appears
import { useEffect, useState } from 'react'
import { listApplications, deleteApplication } from '../lib/applicationsApi'
import {
  ALL,
  SORT_ADDED,
  SORT_OPTIONS,
  filterByStatus,
  sortApplications,
} from '../lib/applicationFilters'
import ApplicationForm from './ApplicationForm'
import ApplicationList from './ApplicationList'
import { STATUSES } from '../constants'
import { friendlyError } from '../lib/errors'

// The main page. It owns the data and talks to the database, and hands
// the pieces to the form and the list to display.
export default function ApplicationsPage() {
  // The page remembers: the full list from the database, whether it's still
  // loading, any loading error, and any error from deleting
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  // Which application is being edited (null means the form is in "add" mode)
  const [editingApp, setEditingApp] = useState(null)
  // The user's current choices from the two dropdowns
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [sortBy, setSortBy] = useState(SORT_ADDED)
  // Bumped after each new application is added, which gives the form a new
  // "key" so React builds it again with empty boxes (see the form below)
  const [addCount, setAddCount] = useState(0)

  // Bumping this number tells the effect below to load the list again
  const [reloadKey, setReloadKey] = useState(0)
  const refresh = () => setReloadKey((k) => k + 1)

  // Loads the applications from the database, newest first, on first render
  // and after every refresh(). Row-level security in the database means only
  // the logged-in user's own rows come back.
  useEffect(() => {
    // If a newer load starts (or the page closes) before this one finishes,
    // ignore this one's result so an old reply can't overwrite a newer one
    let ignore = false

    listApplications()
      // If the request crashes instead of returning an error, treat the crash
      // like any other error, so "Loading…" can't stay on screen forever
      .catch((err) => ({ data: null, error: err }))
      .then(({ data, error }) => {
        if (ignore) return
        if (error) {
          setError(friendlyError(error))
        } else {
          setError(null)
          setApplications(data)
        }
        setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  async function handleDelete(id) {
    // Ask first, because deleting can't be undone
    const confirmed = window.confirm(
      'Delete this application? This cannot be undone.',
    )
    if (!confirmed) return

    setActionError(null)

    // try/catch also handles the request crashing, not just returning an error
    let result
    try {
      result = await deleteApplication(id)
    } catch (err) {
      result = { error: err }
    }
    const { error } = result

    if (error) {
      setActionError(friendlyError(error))
      return
    }

    // If the deleted application was open in the form, leave edit mode,
    // otherwise the form would keep editing a row that no longer exists
    if (editingApp?.id === id) setEditingApp(null)

    // Reload the list so the deleted row disappears from the screen
    refresh()
  }

  // Called when Edit is clicked: open that application in the form, and
  // clear any old delete error so it doesn't hang around
  function handleEdit(app) {
    setActionError(null)
    setEditingApp(app)
  }

  // Called by the form after a successful save: leave edit mode, empty the
  // form, clear any old delete error, and refresh the list
  function handleSaved() {
    setActionError(null)
    setEditingApp(null)
    setAddCount((n) => n + 1)
    refresh()
  }

  // Filtering and sorting happen here in the browser, on the list we already
  // loaded, so changing a dropdown doesn't need another trip to the database.
  const visibleApplications = sortApplications(
    filterByStatus(applications, statusFilter),
    sortBy,
  )

  return (
    <div>
      {/* The "key" makes React build a fresh form whenever we switch between
          adding and editing different applications, so the boxes refill with
          the right values. Without it, the old typed values would stay.
          addCount is part of the key too, so after adding an application the
          form is rebuilt with empty boxes, ready for the next one. */}
      <ApplicationForm
        key={editingApp ? editingApp.id : `new-${addCount}`}
        editingApp={editingApp}
        onSaved={handleSaved}
        onCancel={() => setEditingApp(null)}
      />
      {actionError && <p role="alert">Error: {actionError}</p>}

      {/* Filter applications by status. Controlled input: React state (statusFilter)
          is the single source of truth for the selected value. */}
      <select
        aria-label="Filter by status"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        {/* ALL means "don't filter"; it isn't a real status */}
        <option value={ALL}>All</option>

        {/* Options come from the shared STATUSES constant so the filter and the
            form can't drift apart when a status is added or renamed. */}
        {STATUSES.map((status) => (
          // key lets React track each item between renders; statuses are unique
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      {/* Sort order for the list. Sorting happens in the browser on the already-filtered
          applications, so changing it doesn't trigger a new database request.
          The choices come from SORT_OPTIONS, shared with the sorting code. */}
      <select
        aria-label="Sort applications"
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value)}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {/* The list only displays; clicking Edit or Delete calls back into this page */}
      <ApplicationList
        applications={visibleApplications}
        loading={loading}
        error={error}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />
    </div>
  )
}
