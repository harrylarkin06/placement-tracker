import { describe, expect, it, vi } from 'vitest'
import { supabase } from './supabaseClient'
import { updateApplication } from './applicationsApi'

vi.mock('./supabaseClient', () => ({ supabase: { from: vi.fn() } }))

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
