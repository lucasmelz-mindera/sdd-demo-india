export const AVATARS = ['🦊', '🐸', '🐼', '🐯', '🐙', '🦄', '🐵', '🐧'] as const

export type Avatar = (typeof AVATARS)[number]

export const MAX_NAME_LENGTH = 16

export function isAvatar(value: unknown): value is Avatar {
  return (AVATARS as readonly unknown[]).includes(value)
}

/** The trimmed name, or `null` when it is empty or longer than 16 characters. */
export function normalizeName(raw: string): string | null {
  const name = raw.trim()
  const length = Array.from(name).length
  return length >= 1 && length <= MAX_NAME_LENGTH ? name : null
}
