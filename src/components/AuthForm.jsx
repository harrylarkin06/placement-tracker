// Lets this page remember things, like what the user has typed
import { useState } from 'react'
// The login, sign up and password reset calls (see lib/authApi.js)
import {
  emailLinkError,
  requestPasswordReset,
  signIn,
  signUp,
} from '../lib/authApi'
import { friendlyAuthError, friendlyError } from '../lib/errors'

// The words for each version of this page: its heading and its main button
const TEXT = {
  login: { heading: 'Log in', submit: 'Log in' },
  signup: { heading: 'Sign up', submit: 'Sign up' },
  reset: { heading: 'Reset password', submit: 'Send reset link' },
}

// If the app was opened from an email link that didn't work (expired, or
// already used), explain that instead of failing silently
const linkErrorMessage = emailLinkError
  ? `That email link didn't work (${emailLinkError}). If you were resetting your password, use "Forgot password?" to get a new link.`
  : null

// The page where visitors who aren't logged in can log in, create an
// account, or ask for a link to reset a forgotten password
export default function AuthForm() {
  // What the page remembers: which mode we're in, what's been typed,
  // any error or info message to show, and whether we're waiting for a reply
  const [mode, setMode] = useState('login') // 'login', 'signup' or 'reset'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(linkErrorMessage)
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Switches to another version of the page, clearing any old messages
  function switchMode(newMode) {
    setMode(newMode)
    setError(null)
    setMessage(null)
  }

  // Runs when the user presses the submit button
  async function handleSubmit(e) {
    e.preventDefault() // stops the browser from refreshing the page
    setError(null)
    setMessage(null)
    setSubmitting(true)

    // try/catch handles the request crashing, not just returning an error;
    // "finally" always runs, so the button can't stay stuck disabled
    try {
      if (mode === 'signup') {
        const { data, error } = await signUp(email, password)
        if (error) {
          setError(friendlyAuthError(error))
        } else if (!data.session) {
          // No "session" (a record that the user is logged in) means
          // they need to confirm their email first
          setMessage('Check your email to confirm your account, then log in.')
        }
        // Otherwise they're logged in straight away, and another part of the app notices
      } else if (mode === 'reset') {
        const { error } = await requestPasswordReset(email)
        if (error) {
          setError(friendlyAuthError(error))
        } else {
          // Worded carefully: for privacy, we never say whether an account
          // exists for an email address
          setMessage(
            `If there's an account for ${email}, we've sent it a link to reset the password. Check your email.`,
          )
        }
      } else {
        const { error } = await signIn(email, password)
        if (error) setError(friendlyAuthError(error))
      }
    } catch (err) {
      // A crash isn't a normal login error, so its message may not make sense
      // to the user. friendlyError shows a general message (and logs the detail).
      setError(friendlyError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h1>{TEXT[mode].heading}</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {/* Resetting only needs the email address, so there's no password box */}
        {mode !== 'reset' && (
          <div>
            <label htmlFor="password">Password</label>
            {/* The 8 character minimum only applies to new accounts. Accounts made
                before it was raised may have shorter passwords, and must still
                be able to log in. Supabase checks the full rules (length,
                letters and numbers) itself, so this is just an early warning.
                autoComplete tells password managers whether to fill in a saved
                password or suggest a new one. aria-describedby makes screen
                readers read out the hint below with the box. */}
            <input
              id="password"
              type="password"
              autoComplete={
                mode === 'signup' ? 'new-password' : 'current-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={mode === 'signup' ? 8 : undefined}
              aria-describedby={mode === 'signup' ? 'password-hint' : undefined}
              required
            />
            {mode === 'signup' && (
              <small id="password-hint">
                At least 8 characters, with letters and numbers.
              </small>
            )}
          </div>
        )}
        {/* Disabled while waiting for a reply, so the user can't click twice */}
        <button type="submit" disabled={submitting}>
          {TEXT[mode].submit}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}

      {/* Switches between the log in, sign up and reset versions of this form.
          <> and </> (a "fragment") group two buttons together without adding
          an extra box to the page. */}
      {mode === 'login' && (
        <>
          <button onClick={() => switchMode('reset')}>Forgot password?</button>{' '}
          <button onClick={() => switchMode('signup')}>
            Need an account? Sign up
          </button>
        </>
      )}
      {mode === 'signup' && (
        <button onClick={() => switchMode('login')}>
          Have an account? Log in
        </button>
      )}
      {mode === 'reset' && (
        <button onClick={() => switchMode('login')}>Back to log in</button>
      )}
    </div>
  )
}
