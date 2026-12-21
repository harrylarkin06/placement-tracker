// Every login-related call lives here, so components never talk to Supabase
// directly (the same idea as applicationsApi.js for the data).
//
// The functions that ask Supabase for something are "async", so they always
// hand back a real Promise that the caller can use .catch() or try/catch on.
import { supabase } from './supabaseClient'

// Where links in emails (confirm account, reset password) send people back
// to: the address this copy of the app is running at, such as the live site
// or http://localhost:5173. Supabase only allows addresses listed under
// Authentication → URL Configuration → Redirect URLs, and uses the Site URL
// for any other.
function appAddress() {
  return window.location.origin
}

// ----- Links from emails -----
// When someone clicks a link in one of our emails, they arrive with details
// after a "#" in the address bar. Supabase reads them and then tidies the
// address bar, so we read them once, as soon as the app loads.
const linkDetails = new URLSearchParams(window.location.hash.slice(1))

// True when the app was opened from a "reset your password" email link.
// (Supabase also sends a PASSWORD_RECOVERY login event, but a moment later.)
export const openedFromResetLink = linkDetails.get('type') === 'recovery'

// Supabase's explanation when an email link didn't work, for example
// "Email link is invalid or has expired". null if there was no problem.
export const emailLinkError = linkDetails.get('error_description')

// Remove the error from the address bar, so reloading the page doesn't show it again
if (emailLinkError) {
  window.history.replaceState(
    null,
    '',
    window.location.pathname + window.location.search,
  )
}

// ----- Calls to the login service -----

// Logs in with an email and password. Resolves to { data, error }.
export async function signIn(email, password) {
  return await supabase.auth.signInWithPassword({ email, password })
}

// Creates an account. Resolves to { data, error }. If data.session is empty,
// the user has to confirm their email before they can log in; the link in
// that email brings them back to this app.
export async function signUp(email, password) {
  return await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: appAddress() },
  })
}

// Logs out. Resolves to { error }.
export async function signOut() {
  return await supabase.auth.signOut()
}

// Emails a "reset your password" link, which brings them back to this app.
// Resolves to { error }. For privacy, Supabase doesn't say whether an account
// exists for that email, so this succeeds either way.
export async function requestPasswordReset(email) {
  return await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: appAddress(),
  })
}

// Sets a new password for whoever is logged in (after a reset link, they are).
// Resolves to { data, error }.
export async function updatePassword(password) {
  return await supabase.auth.updateUser({ password })
}

// Calls onChange(event, session) straight away with the current login state
// (event "INITIAL_SESSION"), then again whenever the user logs in or out, or
// arrives from a reset link (event "PASSWORD_RECOVERY").
// Returns a function that stops watching.
export function watchLoginState(onChange) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(onChange)
  return () => subscription.unsubscribe()
}
