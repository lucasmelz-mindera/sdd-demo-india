import { describe, expect, it } from 'vitest'
import { applyAction, initialState } from './rules'
import { isNewerState, parseMessage } from './protocol'
import type { GameState } from './types'

function playing(): GameState {
  return applyAction(
    initialState({ name: 'Ana', emoji: '🦊' }),
    { type: 'join', player: { name: 'Ben', emoji: '🐸' } },
    'O',
  )
}

describe('parseMessage: valid messages', () => {
  it('parses roomFull', () => {
    expect(parseMessage({ type: 'roomFull' })).toEqual({ type: 'roomFull' })
  })

  it('drops extra fields on roomFull', () => {
    expect(parseMessage({ type: 'roomFull', extra: 1 })).toEqual({ type: 'roomFull' })
  })

  it('parses join and trims the name', () => {
    expect(parseMessage({ type: 'join', name: '  Ben ', emoji: '🐸' })).toEqual({
      type: 'join',
      name: 'Ben',
      emoji: '🐸',
    })
  })

  it('parses move for every cell 0..8', () => {
    for (let cell = 0; cell <= 8; cell++) {
      expect(parseMessage({ type: 'move', cell })).toEqual({ type: 'move', cell })
    }
  })

  it('parses playAgain', () => {
    expect(parseMessage({ type: 'playAgain' })).toEqual({ type: 'playAgain' })
    expect(parseMessage({ type: 'playAgain', cell: 3 })).toEqual({ type: 'playAgain' })
  })

  it('parses state', () => {
    const state = applyAction(playing(), { type: 'move', cell: 4 }, 'X')
    expect(parseMessage({ type: 'state', state })).toEqual({ type: 'state', state })
  })

  it('parses state while waiting for O', () => {
    const state = initialState({ name: 'Ana', emoji: '🦊' })
    expect(parseMessage({ type: 'state', state })).toEqual({ type: 'state', state })
  })

  it('parses state with a draw or a win result', () => {
    const base = playing()
    const draw = { ...base, result: 'draw' }
    const win = { ...base, result: { winner: 'X', line: [0, 4, 8] } }
    expect(parseMessage({ type: 'state', state: draw })).toEqual({ type: 'state', state: draw })
    expect(parseMessage({ type: 'state', state: win })).toEqual({ type: 'state', state: win })
  })

  it('drops unknown extra fields', () => {
    expect(parseMessage({ type: 'move', cell: 3, extra: true })).toEqual({ type: 'move', cell: 3 })
  })
})

describe('parseMessage: invalid input → null', () => {
  it('rejects non-objects', () => {
    for (const data of [null, undefined, 42, 'move', true, [], [{ type: 'move', cell: 1 }]]) {
      expect(parseMessage(data)).toBeNull()
    }
  })

  it('rejects a wrong or missing type', () => {
    expect(parseMessage({ type: 'hello' })).toBeNull()
    expect(parseMessage({ type: 7, cell: 1 })).toBeNull()
    expect(parseMessage({ cell: 1 })).toBeNull()
  })

  it('rejects bad move cells', () => {
    for (const cell of [9, -1, 1.5, '1', null, Number.NaN]) {
      expect(parseMessage({ type: 'move', cell })).toBeNull()
    }
    expect(parseMessage({ type: 'move' })).toBeNull()
  })

  it('rejects join with a bad name', () => {
    expect(parseMessage({ type: 'join', name: '', emoji: '🐸' })).toBeNull()
    expect(parseMessage({ type: 'join', name: '   ', emoji: '🐸' })).toBeNull()
    expect(parseMessage({ type: 'join', name: 'a'.repeat(17), emoji: '🐸' })).toBeNull()
    expect(parseMessage({ type: 'join', name: 5, emoji: '🐸' })).toBeNull()
    expect(parseMessage({ type: 'join', emoji: '🐸' })).toBeNull()
  })

  it('rejects join with an emoji outside the set', () => {
    expect(parseMessage({ type: 'join', name: 'Ben', emoji: '🐶' })).toBeNull()
    expect(parseMessage({ type: 'join', name: 'Ben' })).toBeNull()
  })

  it('rejects malformed state', () => {
    const good = playing()
    const bad: unknown[] = [
      undefined,
      'state',
      { ...good, seq: -1 },
      { ...good, seq: 1.5 },
      { ...good, seq: '1' },
      { ...good, board: good.board.slice(0, 8) },
      { ...good, board: [...good.board.slice(0, 8), 'Z'] },
      { ...good, turn: 'Z' },
      { ...good, starter: undefined },
      { ...good, result: 'win' },
      { ...good, result: { winner: 'X', line: [0, 1] } },
      { ...good, result: { winner: 'Q', line: [0, 1, 2] } },
      { ...good, result: { winner: 'X', line: [0, 1, 9] } },
      { ...good, players: null },
      { ...good, players: { X: null, O: null } },
      { ...good, players: { X: { name: 'Ana', emoji: '🐶' }, O: null } },
      { ...good, players: { X: { name: '', emoji: '🦊' }, O: null } },
      { ...good, players: { X: good.players.X, O: { name: 'Ben' } } },
    ]
    for (const state of bad) expect(parseMessage({ type: 'state', state })).toBeNull()
  })
})

describe('isNewerState', () => {
  it('accepts the first snapshot', () => {
    expect(isNewerState(null, playing())).toBe(true)
  })

  it('accepts only a strictly newer seq', () => {
    const current = playing()
    expect(isNewerState(current, { ...current, seq: current.seq + 1 })).toBe(true)
    expect(isNewerState(current, { ...current })).toBe(false)
    expect(isNewerState(current, { ...current, seq: current.seq - 1 })).toBe(false)
  })
})
