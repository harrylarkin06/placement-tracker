import { afterEach, describe, expect, it, vi } from 'vitest'
import { createClient } from '@supabase/supabase-js'

// Never make a real connection: replace createClient with a fake
vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({})) }))

// supabaseClient.js reads the settings once, when it's first imported. So each
// test sets the settings, clears the remembered copy of the file
// (resetModules), and imports it fresh.
async function loadWith({ url, key }) {
  vi.stubEnv('VITE_SUPABASE_URL', url)
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', key)
  vi.resetModules()
  return import('./supabaseClient')
}

afterEach(() => {
  // Put the real settings back for the other tests
  vi.unstubAllEnvs()
})

describe('supabaseClient', () => {
  it('connects when both settings are present', async () => {
    const { configError, supabase } = await loadWith({
      url: 'https://example.supabase.co',
      key: 'public-anon-key',
    })

    expect(configError).toBeNull()
    expect(supabase).not.toBeNull()
    expect(createClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'public-anon-key',
    )
  })

  it('names the missing URL and does not connect', async () => {
    const { configError, supabase } = await loadWith({
      url: '',
      key: 'public-anon-key',
    })

    expect(configError).toMatch(/^Missing VITE_SUPABASE_URL\./)
    expect(configError).toMatch(/\.env\.example/)
    expect(supabase).toBeNull()
    expect(createClient).not.toHaveBeenCalled()
  })

  it('names the missing key', async () => {
    const { configError } = await loadWith({
      url: 'https://example.supabase.co',
      key: '',
    })

    expect(configError).toMatch(/^Missing VITE_SUPABASE_ANON_KEY\./)
  })

  it('names both when both are missing', async () => {
    const { configError } = await loadWith({ url: '', key: '' })

    expect(configError).toMatch(
      /^Missing VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY\./,
    )
  })
})
