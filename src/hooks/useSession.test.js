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

    expect(result.current).toEqual({ session: null, loading: true })
  })

  it('reports an existing login from a previous visit', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', session)

    expect(result.current).toEqual({ session, loading: false })
  })

  it('reports logged out when there is no existing login', () => {
    const { send } = fakeAuthEvents()
    const { result } = renderHook(() => useSession())

    send('INITIAL_SESSION', null)

    expect(result.current).toEqual({ session: null, loading: false })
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
