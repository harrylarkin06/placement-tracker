// Lets this form remember what the user has typed
import { useState } from 'react'
// Saves the new password (see lib/authApi.js)
import { updatePassword } from '../lib/authApi'
import { friendlyAuthError, friendlyError } from '../lib/errors'

// Shown after someone clicks the link in a "reset your password" email.
// The link has already logged them in; this is where they choose the new
// password. onDone is a function from the parent to call once it's saved.
export default function SetNewPasswordForm({ onDone }) {
  // What the form remembers: the password typed twice (to catch typos),
  // any error to show, and whether we're waiting for a reply
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Runs when the user presses the save button
  async function handleSubmit(e) {
    e.preventDefault() // stops the browser from refreshing the page
    setError(null)

    // Catch a typo before saving, since there's no old password to fall back on
    if (password !== confirmPassword) {
      setError("The passwords don't match.")
      return
    }

    setSaving(true)
    // try/catch handles the request crashing, not just returning an error;
    // "finally" always runs, so the button can't stay stuck on "Saving…"
    try {
      const { error } = await updatePassword(password)
      if (error) {
        // Supabase's own messages here are readable, like "New password
        // should be different from the old password."
        setError(friendlyAuthError(error))
        return
      }
      onDone()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h1>Choose a new password</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="new-password">New password</label>
          {/* The same rules as signing up. aria-describedby makes screen
              readers read out the hint below with the box. */}
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            aria-describedby="new-password-hint"
            required
          />
          <small id="new-password-hint">
            At least 8 characters, with letters and numbers.
          </small>
        </div>
        <div>
          <label htmlFor="confirm-password">Type it again</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        {error && <p role="alert">{error}</p>}

        {/* Disabled while saving, so the user can't click twice */}
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </div>
  )
}
