import type { Action, Cell, GameState, Mark, Player } from './types'

const emptyBoard = (): Cell[] => Array<Cell>(9).fill(null)

export const isCellIndex = (cell: number): boolean => Number.isInteger(cell) && cell >= 0 && cell <= 8

export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X')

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
      return { ...state, seq: state.seq + 1, board, turn: other(by) }
    }
    default:
      // playAgain and leave arrive with wins/draws (#9) and players leaving (#11).
      return state
  }
}
