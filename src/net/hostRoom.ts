import { Peer, type DataConnection } from 'peerjs'
import { parseMessage } from '../games/tictactoe/protocol'
import { applyAction, initialState } from '../games/tictactoe/rules'
import type { Action, GameState, Message, Player } from '../games/tictactoe/types'
import { generateRoomId, hostPeerId } from '../room/roomId'

export type HostRoomEvents = { onState(state: GameState): void }

export type HostRoom = {
  readonly roomId: string
  readonly state: GameState
  /** The host's own actions, applied as X. */
  act(action: Action): void
  close(): void
}

export class CreateRoomError extends Error {
  readonly type: string

  constructor(type: string) {
    super(`Couldn't create the room (${type})`)
    this.type = type
  }
}

/** Registers `tictactoe-sdd-<roomId>` on the PeerJS cloud and holds the room's only GameState. */
export function createHostRoom(host: Player, events: HostRoomEvents): Promise<HostRoom> {
  const roomId = generateRoomId()
  const peer = new Peer(hostPeerId(roomId))
  let state = initialState(host)
  let guest: DataConnection | null = null

  const send = (conn: DataConnection, msg: Message) => {
    if (conn.open) void conn.send(msg)
  }

  const update = (next: GameState) => {
    if (next === state) return
    state = next
    events.onState(state)
  }

  const room: HostRoom = {
    roomId,
    get state() {
      return state
    },
    act(action) {
      update(applyAction(state, action, 'X'))
      if (guest) send(guest, { type: 'state', state })
    },
    close() {
      peer.destroy()
    },
  }

  peer.on('connection', (conn) => {
    if (guest) {
      // Room full: the roomFull message lands with #10; for now the newcomer is just turned away.
      conn.on('open', () => conn.close())
      return
    }
    guest = conn
    conn.on('data', (data) => {
      const msg = parseMessage(data)
      if (msg?.type === 'join') update(applyAction(state, { type: 'join', player: { name: msg.name, emoji: msg.emoji } }, 'O'))
      else if (msg?.type === 'move' || msg?.type === 'playAgain') update(applyAction(state, msg, 'O'))
      else return
      // Changed or not, the guest gets the current state; a rejected action is answered this way.
      send(conn, { type: 'state', state })
    })
  })

  return new Promise((resolve, reject) => {
    peer.once('open', () => resolve(room))
    peer.on('error', (error) => {
      if (peer.open) return
      peer.destroy()
      reject(new CreateRoomError(error.type))
    })
  })
}
