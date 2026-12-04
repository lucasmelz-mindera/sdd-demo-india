import { describe, expect, it } from 'vitest'
import { applyAction, initialState } from './rules'
import type { GameState, Player } from './types'

const ana: Player = { name: 'Ana', emoji: '🦊' }
const ben: Player = { name: 'Ben', emoji: '🐸' }

function playing(): GameState {
  return applyAction(initialState(ana), { type: 'join', player: ben }, 'O')
}

function play(state: GameState, moves: [cell: number, by: 'X' | 'O'][]) {
  return moves.reduce((s, [cell, by]) => applyAction(s, { type: 'move', cell }, by), state)
}

describe('initialState', () => {
  it('is an empty board waiting for O, X to start, seq 0', () => {
    expect(initialState(ana)).toEqual({
      seq: 0,
      board: [null, null, null, null, null, null, null, null, null],
      turn: 'X',
      starter: 'X',
      result: null,
      players: { X: ana, O: null },
    })
  })
})

describe('join', () => {
  it('seats the guest as O with X to move', () => {
    const state = playing()
    expect(state.players).toEqual({ X: ana, O: ben })
    expect(state.turn).toBe('X')
    expect(state.starter).toBe('X')
    expect(state.seq).toBe(1)
  })

  it('is rejected when O is already present', () => {
    const state = playing()
    const carl: Player = { name: 'Carl', emoji: '🐼' }
    expect(applyAction(state, { type: 'join', player: carl }, 'O')).toBe(state)
  })

  it('is rejected from X', () => {
    const state = initialState(ana)
    expect(applyAction(state, { type: 'join', player: ben }, 'X')).toBe(state)
  })
})

describe('move', () => {
  it('places the mark and passes the turn', () => {
    const state = applyAction(playing(), { type: 'move', cell: 4 }, 'X')
    expect(state.board[4]).toBe('X')
    expect(state.turn).toBe('O')
    const next = applyAction(state, { type: 'move', cell: 0 }, 'O')
    expect(next.board[0]).toBe('O')
    expect(next.turn).toBe('X')
  })

  it('does not mutate the previous state', () => {
    const before = playing()
    applyAction(before, { type: 'move', cell: 4 }, 'X')
    expect(before.board[4]).toBeNull()
  })

  it('is rejected out of turn', () => {
    const state = playing()
    expect(applyAction(state, { type: 'move', cell: 0 }, 'O')).toBe(state)
    const afterX = applyAction(state, { type: 'move', cell: 0 }, 'X')
    expect(applyAction(afterX, { type: 'move', cell: 1 }, 'X')).toBe(afterX)
  })

  it('is rejected on a taken cell', () => {
    const state = play(playing(), [[4, 'X']])
    expect(applyAction(state, { type: 'move', cell: 4 }, 'O')).toBe(state)
  })

  it('is rejected out of range', () => {
    const state = playing()
    for (const cell of [-1, 9, 1.5, Number.NaN]) {
      expect(applyAction(state, { type: 'move', cell }, 'X')).toBe(state)
    }
  })

  it('is rejected before O has joined', () => {
    const state = initialState(ana)
    expect(applyAction(state, { type: 'move', cell: 0 }, 'X')).toBe(state)
  })
})

describe('seq', () => {
  it('increments only on accepted actions', () => {
    let state = playing()
    expect(state.seq).toBe(1)
    state = applyAction(state, { type: 'move', cell: 0 }, 'X')
    expect(state.seq).toBe(2)
    state = applyAction(state, { type: 'move', cell: 0 }, 'O') // taken
    state = applyAction(state, { type: 'move', cell: 1 }, 'X') // out of turn
    state = applyAction(state, { type: 'join', player: ben }, 'O') // already joined
    expect(state.seq).toBe(2)
    state = applyAction(state, { type: 'move', cell: 1 }, 'O')
    expect(state.seq).toBe(3)
  })
})
