import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  NETWORK_MESSAGE,
  friendlyAuthError,
  friendlyError,
  isNetworkError,
} from './errors'

beforeEach(() => {
  // friendlyError logs the original error; keep test output quiet
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('isNetworkError', () => {
  it.each([
    'TypeError: Failed to fetch', // Chrome
    'TypeError: NetworkError when attempting to fetch resource.', // Firefox
    'TypeError: Load failed', // Safari
    'TypeError: fetch failed', // Node
  ])('recognises "%s"', (message) => {
    expect(isNetworkError({ message })).toBe(true)
  })

  it('recognises Supabase auth network errors by name', () => {
    expect(
      isNetworkError({ name: 'AuthRetryableFetchError', message: '' }),
    ).toBe(true)
  })

  it('does not treat a database refusal as a network error', () => {
    expect(
      isNetworkError({
        message: 'new row violates check constraint',
        code: '23514',
      }),
    ).toBe(false)
  })

  it('copes with a missing error', () => {
    expect(isNetworkError(undefined)).toBe(false)
  })
})

describe('friendlyError', () => {
  it.each([
    ['23514', 'Some of those details are not allowed'],
    ['42501', "You don't have permission"],
    ['PGRST301', 'Your session has expired'],
    ['PGRST303', 'Your session has expired'],
    ['NOT_FOUND', 'This application no longer exists'],
    ['XX000', 'Something went wrong'],
  ])('maps code %s to a readable message', (code, expected) => {
    expect(friendlyError({ code, message: 'raw' })).toContain(expected)
  })

  it('uses the network message for failed requests', () => {
    expect(
      friendlyError({ message: 'TypeError: Failed to fetch', code: '' }),
    ).toBe(NETWORK_MESSAGE)
  })

  it('never shows the raw database message', () => {
    const raw = 'new row violates check constraint "applications_status_check"'
    expect(friendlyError({ code: '23514', message: raw })).not.toContain(raw)
  })

  it('logs the original error for debugging', () => {
    const error = { code: '23514', message: 'raw' }
    friendlyError(error)
    expect(console.error).toHaveBeenCalledWith(error)
  })
})

describe('friendlyAuthError', () => {
  it("keeps Supabase's own auth message", () => {
    expect(friendlyAuthError({ message: 'Invalid login credentials' })).toBe(
      'Invalid login credentials',
    )
  })

  it('replaces network failures', () => {
    expect(
      friendlyAuthError({
        name: 'AuthRetryableFetchError',
        message: 'Failed to fetch',
      }),
    ).toBe(NETWORK_MESSAGE)
  })
})
