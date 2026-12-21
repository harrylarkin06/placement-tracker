// Lets this file remember the login state, and run code when the app starts
import { useState, useEffect } from 'react'
// Watches the login service for us (see lib/authApi.js)
import { openedFromResetLink, watchLoginState } from '../lib/authApi'

// A reusable helper that tells any page whether someone is logged in.
// A "session" is a record that the user is logged in; it is empty if nobody is.
export function useSession() {
  const [session, setSession] = useState(null)
  // True until we've checked for an existing login, so the app doesn't
  // briefly show the login page to someone who is already logged in
  const [loading, setLoading] = useState(true)
  // True when the user arrived from a "reset your password" email link and
  // hasn't chosen a new password yet. The link logs them in, but they should
  // see the "choose a new password" form before anything else.
  const [recovering, setRecovering] = useState(openedFromResetLink)

  // Runs once when the app first loads (the empty [] at the bottom means "only once")
  useEffect(() => {
    // 1. Watch for login changes. Supabase calls this function straight away
    //    with an "INITIAL_SESSION" event saying whether the user was already
    //    logged in from a previous visit (an empty session if that check
    //    failed, so they're treated as logged out rather than "Loading…"
    //    forever). After that it's called again whenever they log in or out.
    //    Using only this one source means an old, slow reply can never
    //    overwrite a newer login or logout.
    const stopWatching = watchLoginState((event, session) => {
      setSession(session)
      // We've heard back at least once, so we now know the login state
      setLoading(false)
      // Arrived from a reset link: show the "choose a new password" form
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      // Logged out: there's no password to reset any more
      if (event === 'SIGNED_OUT') setRecovering(false)
      // A working reset link always logs the user in. If the first check
      // finds nobody logged in, the link didn't work, so don't ask for a new
      // password later when they log in the normal way.
      if (event === 'INITIAL_SESSION' && !session) setRecovering(false)
    })

    // 2. Stop watching when this is no longer needed, to avoid wasting memory
    return stopWatching
  }, [])

  // Called once the new password has been saved
  const finishRecovery = () => setRecovering(false)

  // Hand the login state back to whichever page asked for it
  return { session, loading, recovering, finishRecovery }
}
