import { describe, expect, it } from 'vitest'
import { formatDate } from './formatDate'

describe('formatDate', () => {
  it('shows a short, readable date', () => {
    expect(formatDate('2026-11-05')).toBe('5 Nov 2026')
  })

  it('handles the first and last days of the year', () => {
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026')
    expect(formatDate('2026-12-31')).toBe('31 Dec 2026')
  })
})
