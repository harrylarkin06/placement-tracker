import { useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { friendlyAuthError, friendlyError } from './lib/errors'
import { useSession } from './hooks/useSession'
import AuthForm from './components/AuthForm'
import ApplicationsPage from './components/ApplicationsPage'

// The top-level component: shows the login form or the app depending on
// whether someone is logged in. A "session" is the record that they are.
export default function App() {
  const { session, loading } = useSession()
  const [signOutError, setSignOutError] = useState(null)

  async function handleSignOut() {
    setSignOutError(null)
    // try/catch also handles the request crashing, not just returning an error
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setSignOutError(friendlyAuthError(error))
    } catch (err) {
      setSignOutError(friendlyError(err))
    }
  }

  // Still checking for an existing login: show nothing yet, so a logged-in
  // user doesn't see the login form flash up on refresh
  if (loading) return <p>Loading…</p>

  // Logged out: show the login form
  if (!session) return <AuthForm />

  // Logged in: everything below only renders for a logged-in user
  return (
    <div>
      <button onClick={handleSignOut}>Log out</button>
      {signOutError && <p role="alert">Couldn't log out: {signOutError}</p>}
      <h1>My applications</h1>
      {/* Keyed by user id so a different account gets a fresh page and
          never sees the previous account's list */}
      <ApplicationsPage key={session.user.id} />
    </div>
  )
}
