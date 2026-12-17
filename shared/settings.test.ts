// Proves the test setup works: Vitest runs, reads TypeScript, and can import
// project files without Nuxt running. Replace once real rule tests exist.
import { describe, expect, it } from 'vitest'
import { settings } from './settings'

describe('settings', () => {
  it('loads as a plain object', () => {
    expect(settings).toBeTypeOf('object')
  })
})
