import { isCellIndex } from './rules'
import type { GameState, Mark } from './types'

export function canPlay(state: GameState, me: Mark, cell: number): boolean {
  return (
    state.players.O !== null &&
    state.result === null &&
    state.turn === me &&
    isCellIndex(cell) &&
    state.board[cell] === null
  )
}

export function statusText(state: GameState, me: Mark): string {
  if (state.turn === me) return 'Your turn'
  return `${state.players[state.turn]?.name}'s turn`
}
