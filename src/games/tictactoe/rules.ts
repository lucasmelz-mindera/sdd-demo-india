import type { Action, Cell, GameState, Mark, Player, Result } from './types'

const emptyBoard = (): Cell[] => Array<Cell>(9).fill(null)

export const isCellIndex = (cell: number): boolean => Number.isInteger(cell) && cell >= 0 && cell <= 8

export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X')

const LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

/** A completed line wins (even on a full board); a full board with no line is a draw. */
export function findResult(board: Cell[]): Result {
  for (const line of LINES) {
    const [a, b, c] = line
    const mark = board[a]
    if (mark && mark === board[b] && mark === board[c]) return { winner: mark, line: [a, b, c] }
  }
  return board.every((cell) => cell !== null) ? 'draw' : null
}

export function initialState(host: Player): GameState {
  return {
    seq: 0,
    board: emptyBoard(),
    turn: 'X',
    starter: 'X',
    result: null,
    players: { X: host, O: null },
  }
}

/** The next state, or the same object when `by` may not take `action` now. */
export function applyAction(state: GameState, action: Action, by: Mark): GameState {
  switch (action.type) {
    case 'join': {
      if (by !== 'O' || state.players.O !== null) return state
      return {
        ...state,
        seq: state.seq + 1,
        board: emptyBoard(),
        turn: 'X',
        starter: 'X',
        result: null,
        players: { X: state.players.X, O: action.player },
      }
    }
    case 'move': {
      const { cell } = action
      if (state.players.O === null || state.result !== null || by !== state.turn) return state
      if (!isCellIndex(cell) || state.board[cell] !== null) return state
      const board = state.board.slice()
      board[cell] = by
      return { ...state, seq: state.seq + 1, board, turn: other(by), result: findResult(board) }
    }
    case 'playAgain': {
      if (state.result === null) return state
      const starter = other(state.starter)
      return { ...state, seq: state.seq + 1, board: emptyBoard(), turn: starter, starter, result: null }
    }
    case 'leave': {
      // Only the host reports its guest gone; the room goes back to waiting for a fresh game 1.
      if (by !== 'X' || state.players.O === null) return state
      return { ...initialState(state.players.X), seq: state.seq + 1 }
    }
  }
}
