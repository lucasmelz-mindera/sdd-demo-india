import { describe, expect, it } from 'vitest'
import { applyAction, findResult, initialState } from './rules'
import type { Cell, GameState, Player } from './types'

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

const LINES: [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function boardOf(s: string): Cell[] {
  return [...s].map((c) => (c === 'X' || c === 'O' ? c : null))
}

/** X wins with `line`; O's two moves sit on cells off that line. Returns the move list. */
function winningGame(line: [number, number, number]): [number, 'X' | 'O'][] {
  const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c))
  return [
    [line[0], 'X'],
    [free[0], 'O'],
    [line[1], 'X'],
    [free[1], 'O'],
    [line[2], 'X'],
  ]
}

/** A full draw, X moving first: X O X / X O O / O X X. */
const DRAW: [number, 'X' | 'O'][] = [
  [0, 'X'],
  [1, 'O'],
  [2, 'X'],
  [4, 'O'],
  [3, 'X'],
  [5, 'O'],
  [7, 'X'],
  [6, 'O'],
  [8, 'X'],
]

describe('findResult', () => {
  it('is null on an empty or unfinished board', () => {
    expect(findResult(boardOf('.........'))).toBeNull()
    expect(findResult(boardOf('XO.X.....'))).toBeNull()
  })

  it.each(LINES)('finds the line %i-%i-%i for either mark', (a, b, c) => {
    for (const mark of ['X', 'O'] as const) {
      const board: Cell[] = Array(9).fill(null)
      board[a] = board[b] = board[c] = mark
      expect(findResult(board)).toEqual({ winner: mark, line: [a, b, c] })
    }
  })

  it('is a draw on a full board with no line', () => {
    expect(findResult(boardOf('XOXXOOOXX'))).toBe('draw')
  })

  it('is a win, not a draw, when the full board has a line', () => {
    expect(findResult(boardOf('XOXOXOXOX'))).toEqual({ winner: 'X', line: [0, 4, 8] })
  })
})

describe('game end through move', () => {
  it.each(LINES)('a move completing %i-%i-%i sets the result', (a, b, c) => {
    const state = play(playing(), winningGame([a, b, c]))
    expect(state.result).toEqual({ winner: 'X', line: [a, b, c] })
  })

  it('O can win too', () => {
    const state = play(playing(), [
      [0, 'X'],
      [3, 'O'],
      [1, 'X'],
      [4, 'O'],
      [8, 'X'],
      [5, 'O'],
    ])
    expect(state.result).toEqual({ winner: 'O', line: [3, 4, 5] })
  })

  it('a full board with no line is a draw', () => {
    expect(play(playing(), DRAW).result).toBe('draw')
  })

  it('a winning last move is a win, not a draw', () => {
    // X O X / O X O / O X X → X fills the board on 8 and completes 0-4-8.
    const state = play(playing(), [
      [0, 'X'],
      [1, 'O'],
      [2, 'X'],
      [3, 'O'],
      [4, 'X'],
      [5, 'O'],
      [7, 'X'],
      [6, 'O'],
      [8, 'X'],
    ])
    expect(state.board.every((cell) => cell !== null)).toBe(true)
    expect(state.result).toEqual({ winner: 'X', line: [0, 4, 8] })
  })

  it('rejects any move after a result', () => {
    const won = play(playing(), winningGame([0, 1, 2]))
    for (const by of ['X', 'O'] as const) {
      expect(applyAction(won, { type: 'move', cell: 8 }, by)).toBe(won)
    }
  })
})

describe('playAgain', () => {
  it('is rejected mid-game', () => {
    const state = play(playing(), [[4, 'X']])
    expect(applyAction(state, { type: 'playAgain' }, 'X')).toBe(state)
    expect(applyAction(state, { type: 'playAgain' }, 'O')).toBe(state)
  })

  it('is rejected while waiting for O', () => {
    const state = initialState(ana)
    expect(applyAction(state, { type: 'playAgain' }, 'X')).toBe(state)
  })

  it.each(['X', 'O'] as const)('is accepted from %s once the game is won', (by) => {
    const won = play(playing(), winningGame([0, 1, 2]))
    const next = applyAction(won, { type: 'playAgain' }, by)
    expect(next.board).toEqual(Array(9).fill(null))
    expect(next.result).toBeNull()
    expect(next.seq).toBe(won.seq + 1)
    expect(next.players).toEqual(won.players)
  })

  it.each(['X', 'O'] as const)('is accepted from %s after a draw', (by) => {
    const drawn = play(playing(), DRAW)
    expect(applyAction(drawn, { type: 'playAgain' }, by).result).toBeNull()
  })

  it('flips the starter X → O → X and gives them the first turn', () => {
    const game1 = play(playing(), winningGame([0, 1, 2]))
    expect(game1.starter).toBe('X')

    const game2 = applyAction(game1, { type: 'playAgain' }, 'O')
    expect(game2.starter).toBe('O')
    expect(game2.turn).toBe('O')
    expect(applyAction(game2, { type: 'move', cell: 0 }, 'X')).toBe(game2)

    // O starts game 2 and wins it on 3-4-5.
    const game2Over = play(game2, [
      [3, 'O'],
      [0, 'X'],
      [4, 'O'],
      [1, 'X'],
      [5, 'O'],
    ])
    expect(game2Over.result).toEqual({ winner: 'O', line: [3, 4, 5] })

    const game3 = applyAction(game2Over, { type: 'playAgain' }, 'X')
    expect(game3.starter).toBe('X')
    expect(game3.turn).toBe('X')
  })
})

describe('leave', () => {
  it('by X resets mid-game to waiting, with seq continuing', () => {
    const state = play(playing(), [
      [4, 'X'],
      [0, 'O'],
    ])
    const next = applyAction(state, { type: 'leave' }, 'X')
    expect(next).toEqual({ ...initialState(ana), seq: state.seq + 1 })
  })

  it('by X resets a finished game after O started it, so X starts again', () => {
    const game1 = play(playing(), winningGame([0, 1, 2]))
    const game2 = applyAction(game1, { type: 'playAgain' }, 'X')
    expect(game2.starter).toBe('O')
    const next = applyAction(game2, { type: 'leave' }, 'X')
    expect(next.players).toEqual({ X: ana, O: null })
    expect(next.board).toEqual(Array(9).fill(null))
    expect(next.turn).toBe('X')
    expect(next.starter).toBe('X')
    expect(next.result).toBeNull()
    expect(next.seq).toBe(game2.seq + 1)
  })

  it('lets the next guest start a fresh game 1 with X to move', () => {
    const left = applyAction(play(playing(), [[4, 'X']]), { type: 'leave' }, 'X')
    const carl: Player = { name: 'Carl', emoji: '🐼' }
    const next = applyAction(left, { type: 'join', player: carl }, 'O')
    expect(next.players).toEqual({ X: ana, O: carl })
    expect(next.board).toEqual(Array(9).fill(null))
    expect(next.turn).toBe('X')
    expect(next.seq).toBe(left.seq + 1)
  })

  it('by O is rejected', () => {
    const state = playing()
    expect(applyAction(state, { type: 'leave' }, 'O')).toBe(state)
  })

  it('while already waiting is rejected', () => {
    const state = initialState(ana)
    expect(applyAction(state, { type: 'leave' }, 'X')).toBe(state)
  })
})
