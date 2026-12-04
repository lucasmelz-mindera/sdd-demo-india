import { isAvatar, normalizeName } from '../../profile'
import { isCellIndex } from './rules'
import type { Cell, GameState, Mark, Message, Player, Result } from './types'

type Obj = Record<string, unknown>

const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isMark = (v: unknown): v is Mark => v === 'X' || v === 'O'
const isCell = (v: unknown): v is Cell => v === null || isMark(v)
const isIndex = (v: unknown): v is number => typeof v === 'number' && isCellIndex(v)

function parsePlayer(v: unknown): Player | null {
  if (!isObject(v) || typeof v.name !== 'string' || !isAvatar(v.emoji)) return null
  const name = normalizeName(v.name)
  return name === null ? null : { name, emoji: v.emoji }
}

function parseResult(v: unknown): Result | undefined {
  if (v === null || v === 'draw') return v
  if (!isObject(v) || !isMark(v.winner) || !Array.isArray(v.line)) return undefined
  const [a, b, c] = v.line
  if (v.line.length !== 3 || !isIndex(a) || !isIndex(b) || !isIndex(c)) return undefined
  return { winner: v.winner, line: [a, b, c] }
}

function parseState(v: unknown): GameState | null {
  if (!isObject(v) || !isObject(v.players)) return null
  const { seq, board, turn, starter } = v
  if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 0) return null
  if (!Array.isArray(board) || board.length !== 9 || !board.every(isCell)) return null
  if (!isMark(turn) || !isMark(starter)) return null
  const result = parseResult(v.result)
  if (result === undefined) return null
  const X = parsePlayer(v.players.X)
  const O = v.players.O === null ? null : parsePlayer(v.players.O)
  if (X === null || (O === null && v.players.O !== null)) return null
  return { seq, board: board.slice(), turn, starter, result, players: { X, O } }
}

/** Every incoming PeerJS message passes through here; anything malformed or unknown is `null`. */
export function parseMessage(data: unknown): Message | null {
  if (!isObject(data)) return null
  switch (data.type) {
    case 'join': {
      const player = parsePlayer(data)
      return player && { type: 'join', ...player }
    }
    case 'move':
      return isIndex(data.cell) ? { type: 'move', cell: data.cell } : null
    case 'playAgain':
      return { type: 'playAgain' }
    case 'state': {
      const state = parseState(data.state)
      return state && { type: 'state', state }
    }
    case 'roomFull':
      return { type: 'roomFull' }
    default:
      return null
  }
}

/** The guest keeps a snapshot only when its `seq` is newer than the one it holds. */
export function isNewerState(current: GameState | null, incoming: GameState): boolean {
  return current === null || incoming.seq > current.seq
}
