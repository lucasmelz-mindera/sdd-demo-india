import { describe, expect, it } from 'vitest'
import { applyAction, initialState } from './rules'
import type { GameState } from './types'
import { canPlay, statusText } from './view'

function playing(): GameState {
  return applyAction(
    initialState({ name: 'Ana', emoji: '🦊' }),
    { type: 'join', player: { name: 'Ben', emoji: '🐸' } },
    'O',
  )
}

describe('statusText', () => {
  it("says 'Your turn' to the player to move", () => {
    const state = playing()
    expect(statusText(state, 'X')).toBe('Your turn')
    const next = applyAction(state, { type: 'move', cell: 0 }, 'X')
    expect(statusText(next, 'O')).toBe('Your turn')
  })

  it("names the opponent when it is their turn", () => {
    const state = playing()
    expect(statusText(state, 'O')).toBe("Ana's turn")
    const next = applyAction(state, { type: 'move', cell: 0 }, 'X')
    expect(statusText(next, 'X')).toBe("Ben's turn")
  })
})

describe('canPlay', () => {
  it('is true for an empty cell on my turn', () => {
    expect(canPlay(playing(), 'X', 0)).toBe(true)
  })

  it('is false off-turn', () => {
    const state = playing()
    expect(canPlay(state, 'O', 0)).toBe(false)
    const next = applyAction(state, { type: 'move', cell: 0 }, 'X')
    expect(canPlay(next, 'X', 1)).toBe(false)
    expect(canPlay(next, 'O', 1)).toBe(true)
  })

  it('is false on a taken cell', () => {
    const state = applyAction(playing(), { type: 'move', cell: 4 }, 'X')
    expect(canPlay(state, 'O', 4)).toBe(false)
  })

  it('is false before O has joined', () => {
    expect(canPlay(initialState({ name: 'Ana', emoji: '🦊' }), 'X', 0)).toBe(false)
  })
})
