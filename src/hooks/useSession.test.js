import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useSession } from './useSession'
import { supabase } from '../lib/supabaseClient'

// Never touch the real login service: replace it with a fake
vi.mock('../lib/supabaseClient', () => ({
  supabase: { auth: { onAuthStateChange: vi.fn() } },
}))

// Makes the fake onAuthStateChange remember the function the hook gives it,
// so each test can "send" login events by calling that function itself
function fakeAuthEvents() {
  const unsubscribe = vi.fn()
  let callback
  supabase.auth.onAuthStateChange.mockImplementation((cb) => {
    callback = cb
    return { data: { subscription: { unsubscribe } } }
  })
  const send = (event, session) => act(() => callback(event, session))
  return { send, unsubscribe }
}

const session = { user: { id: 'user-1' } }

describe('useSession', () => {
  it('is loading until the first login event arrives', () => {
    fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    expect(result.current).toMatchObject({
      session: null,
      loading: true,
      recovering: false,
    })
  })

  it('reports an existing login from a previous visit', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', session)

    expect(result.current).toMatchObject({ session, loading: false })
  })

  it('reports logged out when there is no existing login', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', null)

    expect(result.current).toMatchObject({ session: null, loading: false })
  })

  it('follows later logins and logouts', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', null)
    send('SIGNED_IN', session)
    expect(result.current.session).toBe(session)

    send('SIGNED_OUT', null)
    expect(result.current.session).toBeNull()
  })

  it('stops watching when it is no longer used', () => {
    const { unsubscribe } = fakeAuthEvents()
    const { unmount } = renderHook(() => useSession())

    unmount()

    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})

describe('useSession: arriving from a "reset your password" link', () => {
  it('reports recovering when Supabase sends PASSWORD_RECOVERY', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', session)
    expect(result.current.recovering).toBe(false)

    send('PASSWORD_RECOVERY', session)
    expect(result.current).toMatchObject({ session, recovering: true })
  })

  it('stops recovering once the new password is saved', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())
    send('PASSWORD_RECOVERY', session)

    act(() => result.current.finishRecovery())

    expect(result.current.recovering).toBe(false)
  })

  it('stops recovering on log out', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())
    send('PASSWORD_RECOVERY', session)

    send('SIGNED_OUT', null)

    expect(result.current.recovering).toBe(false)
  })

  it('forgets a reset link that did not log anyone in', async () => {
    // Open the app from a reset link (authApi reads this once, on import)
    window.history.replaceState(null, '', '/#access_token=bad&type=recovery')
    vi.resetModules()
    const { useSession: freshUseSession } = await import('./useSession')
    const { supabase: freshSupabase } = await import('../lib/supabaseClient')
    window.history.replaceState(null, '', '/')
    let onAuthChange
    freshSupabase.auth.onAuthStateChange.mockImplementation((callback) => {
      onAuthChange = callback
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    })

    const { result } = renderHook(() => freshUseSession())
    expect(result.current.recovering).toBe(true)

    // The link's tokens didn't work, so nobody is logged in
    act(() => onAuthChange('INITIAL_SESSION', null))
    expect(result.current.recovering).toBe(false)

    // Logging in the normal way afterwards goes straight to the app
    act(() => onAuthChange('SIGNED_IN', session))
    expect(result.current.recovering).toBe(false)
  })

  it('keeps recovering if INITIAL_SESSION arrives after PASSWORD_RECOVERY', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    // The order of these two events isn't guaranteed; either way the
    // user should still be asked for a new password
    send('PASSWORD_RECOVERY', session)
    send('INITIAL_SESSION', session)

    expect(result.current.recovering).toBe(true)
  })
})
