import { afterEach, describe, expect, it, vi } from 'vitest'
import { supabase } from './supabaseClient'
import {
  requestPasswordReset,
  signIn,
  signOut,
  signUp,
  updatePassword,
  watchLoginState,
} from './authApi'

// Never touch the real login service: replace it with fakes
vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
  },
}))

// authApi reads the address bar once, when it's first imported. So these
// tests put an email link's details in the address bar, clear the
// remembered copy of the file (resetModules), and import it fresh.
async function loadWithAddress(hash) {
  window.history.replaceState(null, '', `/${hash}`)
  vi.resetModules()
  return import('./authApi')
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('authApi: arriving from an email link', () => {
  it('notices a "reset your password" link', async () => {
    const api = await loadWithAddress(
      '#access_token=abc&refresh_token=def&type=recovery',
    )

    expect(api.openedFromResetLink).toBe(true)
    expect(api.emailLinkError).toBeNull()
    // Supabase still needs these details, so they're left in place
    expect(window.location.hash).toContain('type=recovery')
  })

  it('notices a link that did not work, and tidies the address bar', async () => {
    const api = await loadWithAddress(
      '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
    )

    expect(api.openedFromResetLink).toBe(false)
    expect(api.emailLinkError).toBe('Email link is invalid or has expired')
    expect(window.location.hash).toBe('')
  })

  it('notices nothing for a normal visit', async () => {
    const api = await loadWithAddress('')

    expect(api.openedFromResetLink).toBe(false)
    expect(api.emailLinkError).toBeNull()
  })
})

describe('authApi: password reset', () => {
  it('emails a reset link that comes back to this app', async () => {
    supabase.auth.resetPasswordForEmail.mockReturnValue(
      thenOnly({ data: {}, error: null }),
    )

    const promise = requestPasswordReset('a@example.com')

    expect(promise).toBeInstanceOf(Promise)
    await promise
    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'a@example.com',
      { redirectTo: window.location.origin },
    )
  })

  it('saves a new password', async () => {
    supabase.auth.updateUser.mockReturnValue(
      thenOnly({ data: {}, error: null }),
    )

    const promise = updatePassword('newpass123')

    expect(promise).toBeInstanceOf(Promise)
    await promise
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      password: 'newpass123',
    })
  })
})

// A reply that, like some Supabase replies, only has .then() and no .catch()
function thenOnly(result) {
  return {
    then: (onDone, onFail) => Promise.resolve(result).then(onDone, onFail),
  }
}

describe('authApi', () => {
  it('logs in with the email and password', async () => {
    const result = { data: {}, error: null }
    supabase.auth.signInWithPassword.mockReturnValue(thenOnly(result))

    const promise = signIn('a@example.com', 'secret123')

    // Always a real Promise, so callers can use .catch()
    expect(promise).toBeInstanceOf(Promise)
    expect(await promise).toEqual(result)
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@example.com',
      password: 'secret123',
    })
  })

  it('signs up with the email and password', async () => {
    supabase.auth.signUp.mockReturnValue(thenOnly({ data: {}, error: null }))

    const promise = signUp('a@example.com', 'secret123')

    expect(promise).toBeInstanceOf(Promise)
    await promise
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'a@example.com',
      password: 'secret123',
      options: { emailRedirectTo: window.location.origin },
    })
  })

  it('logs out', async () => {
    supabase.auth.signOut.mockReturnValue(thenOnly({ error: null }))

    const promise = signOut()

    expect(promise).toBeInstanceOf(Promise)
    expect(await promise).toEqual({ error: null })
  })

  it('watches login changes and can stop watching', () => {
    const unsubscribe = vi.fn()
    supabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe } },
    })
    const onChange = vi.fn()

    const stopWatching = watchLoginState(onChange)

    expect(supabase.auth.onAuthStateChange).toHaveBeenCalledWith(onChange)
    expect(unsubscribe).not.toHaveBeenCalled()
    stopWatching()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})
