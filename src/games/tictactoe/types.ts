import type { Avatar } from '../../profile'

export type Mark = 'X' | 'O'
export type Cell = Mark | null
export type Player = { name: string; emoji: Avatar }
export type Result = null | 'draw' | { winner: Mark; line: [number, number, number] }

export type GameState = {
  seq: number // +1 on every change
  board: Cell[] // length 9, row-major
  turn: Mark
  starter: Mark // who started the current game
  result: Result
  players: { X: Player; O: Player | null } // O null = waiting
}

export type Action =
  | { type: 'join'; player: Player }
  | { type: 'move'; cell: number } // 0..8
  | { type: 'playAgain' }
  | { type: 'leave' } // host-only, on guest disconnect

/** On the wire. */
export type Message =
  | { type: 'join'; name: string; emoji: Avatar }
  | { type: 'move'; cell: number }
  | { type: 'playAgain' }
  | { type: 'state'; state: GameState }
  | { type: 'roomFull' }
