// @vitest-environment node
// (This file reads files from disk and draws nothing, so it runs in plain
// Node instead of the simulated browser the other tests use.)
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEFAULT_STATUS, STATUSES } from './constants'

// The allowed statuses are written down twice: in STATUSES (for the app) and
// in the database's status check rule (in supabase/migrations). These tests
// read the SQL files and fail if the two lists drift apart, so adding or
// renaming a status in only one place is caught before it's merged.

const migrationsFolder = new URL('../supabase/migrations/', import.meta.url)

// All migration files joined together, oldest first (file names start with
// the date, so sorting by name puts them in order)
function allMigrationsSql() {
  return readdirSync(migrationsFolder)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => readFileSync(new URL(name, migrationsFolder), 'utf8'))
    .join('\n')
}

// The quoted values inside the most recent "status in (...)" rule, in order.
// The most recent one wins because a later migration would replace an earlier one.
function statusesInDatabase() {
  const rules = [...allMigrationsSql().matchAll(/status\s+in\s*\(([^)]*)\)/gi)]
  const latest = rules.at(-1)[1]
  return [...latest.matchAll(/'([^']*)'/g)].map((match) => match[1])
}

describe('statuses', () => {
  it('match the database check rule exactly, in the same order', () => {
    expect(statusesInDatabase()).toEqual(STATUSES)
  })

  it('use the same default as the database column', () => {
    const match = allMigrationsSql().match(
      /status\s+text\s+not\s+null\s+default\s+'([^']*)'/i,
    )
    expect(match[1]).toBe(DEFAULT_STATUS)
  })
})
