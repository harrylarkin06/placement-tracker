// Runs before every test file
import '@testing-library/jest-dom/vitest' // adds matchers like toBeInTheDocument()
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Remove anything rendered by the previous test
afterEach(() => cleanup())
