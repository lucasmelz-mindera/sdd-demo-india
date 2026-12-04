import { describe, expect, it } from 'vitest'
import { AVATARS, isAvatar, normalizeName } from './profile'

describe('normalizeName', () => {
  it('trims surrounding whitespace', () => {
    expect(normalizeName('  Ana  ')).toBe('Ana')
  })

  it('rejects an empty or blank name', () => {
    expect(normalizeName('')).toBeNull()
    expect(normalizeName('   ')).toBeNull()
  })

  it('accepts 16 characters', () => {
    expect(normalizeName('a'.repeat(16))).toBe('a'.repeat(16))
  })

  it('rejects 17 or more characters', () => {
    expect(normalizeName('a'.repeat(17))).toBeNull()
    expect(normalizeName('a'.repeat(40))).toBeNull()
  })

  it('counts length after trimming', () => {
    expect(normalizeName(`  ${'a'.repeat(16)}  `)).toBe('a'.repeat(16))
  })
})

describe('AVATARS', () => {
  it('is the fixed set of 8 emoji, fox first', () => {
    expect(AVATARS).toEqual(['🦊', '🐸', '🐼', '🐯', '🐙', '🦄', '🐵', '🐧'])
  })

  it('isAvatar accepts only emoji from the set', () => {
    expect(isAvatar('🐸')).toBe(true)
    expect(isAvatar('🐶')).toBe(false)
    expect(isAvatar(1)).toBe(false)
  })
})
