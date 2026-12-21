import { describe, expect, it, vi } from 'vitest'
import { supabase } from './supabaseClient'
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication,
} from './applicationsApi'

vi.mock('./supabaseClient', () => ({ supabase: { from: vi.fn() } }))

// Like a real Supabase query: it has .then() but no .catch() or .finally().
// A plain Promise would hide the bug where a caller uses .catch().
function supabaseLikeQuery(result) {
  const query = {
    then: (onDone, onFail) => Promise.resolve(result).then(onDone, onFail),
  }
  // Each chained step (.select, .order, .eq, ...) returns the same query
  for (const step of ['select', 'order', 'insert', 'delete', 'eq']) {
    query[step] = () => query
  }
  return query
}

describe('every function returns a real Promise', () => {
  const result = { data: [], error: null }

  it.each([
    ['listApplications', () => listApplications()],
    ['createApplication', () => createApplication({ company: 'Acme' })],
    ['deleteApplication', () => deleteApplication('a1')],
  ])('%s can be used with .catch()', async (_name, call) => {
    supabase.from.mockReturnValue(supabaseLikeQuery(result))

    const promise = call()

    expect(promise).toBeInstanceOf(Promise)
    expect(await promise.catch(() => 'crashed')).toEqual(result)
  })
})

// Fakes supabase.from(...).update(...).eq(...).select() resolving to `result`
function fakeUpdateResult(result) {
  const select = vi.fn().mockResolvedValue(result)
  const eq = vi.fn(() => ({ select }))
  const update = vi.fn(() => ({ eq }))
  supabase.from.mockReturnValue({ update })
  return { update, eq }
}

describe('updateApplication', () => {
  it('updates the row with the given id and returns it', async () => {
    const row = { id: 'a1', company: 'Acme' }
    const { update, eq } = fakeUpdateResult({ data: [row], error: null })

    const result = await updateApplication('a1', { company: 'Acme' })

    expect(supabase.from).toHaveBeenCalledWith('applications')
    expect(update).toHaveBeenCalledWith({ company: 'Acme' })
    expect(eq).toHaveBeenCalledWith('id', 'a1')
    expect(result).toEqual({ data: row, error: null })
  })

  it('reports NOT_FOUND when no row matched', async () => {
    fakeUpdateResult({ data: [], error: null })

    const result = await updateApplication('gone', { company: 'Acme' })

    expect(result.data).toBeNull()
    expect(result.error.code).toBe('NOT_FOUND')
  })

  it('passes database errors through', async () => {
    const error = { code: '23514', message: 'check violation' }
    fakeUpdateResult({ data: null, error })

    expect(await updateApplication('a1', {})).toEqual({ data: null, error })
  })
})
