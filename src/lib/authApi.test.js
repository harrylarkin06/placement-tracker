import { describe, expect, it, vi } from 'vitest'
import { supabase } from './supabaseClient'
import { signIn, signOut, signUp, watchLoginState } from './authApi'

// Never touch the real login service: replace it with fakes
vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(),
    },
  },
}))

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
