// Lets this page remember things, like what the user has typed
import { useState } from 'react'
// The shared connection to our database and login service
import { supabase } from '../lib/supabaseClient'
import { friendlyAuthError, friendlyError } from '../lib/errors'

// The page where visitors who aren't logged in can log in or create an account
export default function AuthForm() {
  // What the page remembers: which mode we're in, what's been typed,
  // any error or info message to show, and whether we're waiting for a reply
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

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
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) {
          setError(friendlyAuthError(error))
        } else if (!data.session) {
          // No "session" (a record that the user is logged in) means
          // they need to confirm their email first
          setMessage('Check your email to confirm your account, then log in.')
        }
        // Otherwise they're logged in straight away, and another part of the app notices
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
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
      <h1>{mode === 'login' ? 'Log in' : 'Sign up'}</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </div>
        {/* Disabled while waiting for a reply, so the user can't click twice */}
        <button type="submit" disabled={submitting}>
          {mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}

      {/* Switches between the log in and sign up versions of this form */}
      <button
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError(null)
          setMessage(null)
        }}
      >
        {mode === 'login'
          ? 'Need an account? Sign up'
          : 'Have an account? Log in'}
      </button>
    </div>
  )
}
