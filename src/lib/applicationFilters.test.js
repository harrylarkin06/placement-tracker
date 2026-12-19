import { describe, expect, it } from 'vitest'
import { ALL, filterByStatus, sortApplications } from './applicationFilters'

const apps = [
  { id: 1, status: 'Applied', deadline: null },
  { id: 2, status: 'Offer', deadline: '2026-12-01' },
  { id: 3, status: 'Applied', deadline: '2026-11-05' },
  { id: 4, status: 'Rejected', deadline: '2027-01-10' },
]
const ids = (list) => list.map((a) => a.id)

describe('filterByStatus', () => {
  it('returns everything for ALL', () => {
    expect(ids(filterByStatus(apps, ALL))).toEqual([1, 2, 3, 4])
  })

  it('keeps only the chosen status', () => {
    expect(ids(filterByStatus(apps, 'Applied'))).toEqual([1, 3])
  })

  it('returns an empty list when nothing matches', () => {
    expect(filterByStatus(apps, 'Interview')).toEqual([])
  })
})

describe('sortApplications', () => {
  it('keeps the original order for "added"', () => {
    expect(ids(sortApplications(apps, 'added'))).toEqual([1, 2, 3, 4])
  })

  it('puts the soonest deadline first and missing deadlines last', () => {
    expect(ids(sortApplications(apps, 'deadline'))).toEqual([3, 2, 4, 1])
  })

  // Separate cases because sort() compares items in an order that depends on
  // their starting positions; one list alone can hide a broken comparison
  it.each([
    [
      'in the middle',
      [
        ['a', '2026-12-01'],
        ['b', null],
        ['c', '2026-11-05'],
      ],
      ['c', 'a', 'b'],
    ],
    [
      'already last',
      [
        ['a', '2026-11-05'],
        ['b', '2026-12-01'],
        ['c', null],
      ],
      ['a', 'b', 'c'],
    ],
    [
      'more than one',
      [
        ['a', null],
        ['b', '2026-11-05'],
        ['c', null],
      ],
      ['b', 'a', 'c'],
    ],
  ])('keeps missing deadlines last when they start %s', (_, rows, expected) => {
    const list = rows.map(([id, deadline]) => ({ id, deadline }))
    expect(ids(sortApplications(list, 'deadline'))).toEqual(expected)
  })

  it('compares across years, not just months', () => {
    const list = [
      { id: 'a', deadline: '2027-01-01' },
      { id: 'b', deadline: '2026-12-31' },
    ]
    expect(ids(sortApplications(list, 'deadline'))).toEqual(['b', 'a'])
  })

  it('does not change the array it is given', () => {
    const copy = structuredClone(apps)
    sortApplications(apps, 'deadline')
    expect(apps).toEqual(copy)
  })
})
