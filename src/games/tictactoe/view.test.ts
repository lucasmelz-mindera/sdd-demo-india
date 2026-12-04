import { describe, expect, it } from 'vitest'
import { applyAction, initialState } from './rules'
import type { GameState } from './types'
import { canPlay, statusText } from './view'

function play(state: GameState, moves: [cell: number, by: 'X' | 'O'][]) {
  return moves.reduce((s, [cell, by]) => applyAction(s, { type: 'move', cell }, by), state)
}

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

describe('statusText at the end of a game', () => {
  const xWins = (): GameState =>
    play(playing(), [
      [0, 'X'],
      [3, 'O'],
      [1, 'X'],
      [4, 'O'],
      [2, 'X'],
    ])
  const oWins = (): GameState =>
    play(playing(), [
      [0, 'X'],
      [3, 'O'],
      [1, 'X'],
      [4, 'O'],
      [8, 'X'],
      [5, 'O'],
    ])
  const draw = (): GameState =>
    play(playing(), [
      [0, 'X'],
      [1, 'O'],
      [2, 'X'],
      [4, 'O'],
      [3, 'X'],
      [5, 'O'],
      [7, 'X'],
      [6, 'O'],
      [8, 'X'],
    ])

  it("tells the winner 'You win!' and the loser '<Name> wins!' when X wins", () => {
    expect(statusText(xWins(), 'X')).toBe('You win!')
    expect(statusText(xWins(), 'O')).toBe('Ana wins!')
  })

  it("tells the winner 'You win!' and the loser '<Name> wins!' when O wins", () => {
    expect(statusText(oWins(), 'O')).toBe('You win!')
    expect(statusText(oWins(), 'X')).toBe('Ben wins!')
  })

  it("shows 'Draw' to both marks", () => {
    expect(statusText(draw(), 'X')).toBe('Draw')
    expect(statusText(draw(), 'O')).toBe('Draw')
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

  it('is false on every cell for both marks after a result', () => {
    const won = play(playing(), [
      [0, 'X'],
      [3, 'O'],
      [1, 'X'],
      [4, 'O'],
      [2, 'X'],
    ])
    for (const me of ['X', 'O'] as const) {
      for (let cell = 0; cell <= 8; cell++) expect(canPlay(won, me, cell)).toBe(false)
    }
  })

  it('is false before O has joined', () => {
    expect(canPlay(initialState({ name: 'Ana', emoji: '🦊' }), 'X', 0)).toBe(false)
  })
})
