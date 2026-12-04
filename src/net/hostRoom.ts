import { Peer, type DataConnection } from 'peerjs'
import { parseMessage } from '../games/tictactoe/protocol'
import { applyAction, initialState } from '../games/tictactoe/rules'
import type { Action, GameState, Message, Player } from '../games/tictactoe/types'
import { generateRoomId, hostPeerId } from '../room/roomId'

export type HostRoomEvents = {
  onState(state: GameState): void
  /** The seated guest's connection closed; the room is already back to waiting. */
  onGuestLeft(name: string): void
}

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

/** Opens `tictactoe-sdd-<roomId>` on the PeerJS cloud; rejects with the PeerJS error type if that fails. */
function openPeer(roomId: string): Promise<Peer> {
  const peer = new Peer(hostPeerId(roomId))
  return new Promise((resolve, reject) => {
    peer.once('open', () => resolve(peer))
    peer.on('error', (error) => {
      if (peer.open) return
      peer.destroy()
      reject(new CreateRoomError(error.type))
    })
  })
}

/** Registers a fresh room ID, retrying once with a new one if it is taken, and holds the room's only GameState. */
export async function createHostRoom(host: Player, events: HostRoomEvents): Promise<HostRoom> {
  let roomId = generateRoomId()
  let peer: Peer
  try {
    peer = await openPeer(roomId)
  } catch (error) {
    if (!(error instanceof CreateRoomError) || error.type !== 'unavailable-id') throw error
    roomId = generateRoomId()
    peer = await openPeer(roomId)
  }
  return hostRoom(peer, roomId, host, events)
}

function hostRoom(peer: Peer, roomId: string, host: Player, events: HostRoomEvents): HostRoom {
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

  // A closing or refreshing tab closes its connection on purpose, so the guest hears about it at once.
  const onPageHide = () => peer.destroy()
  window.addEventListener('pagehide', onPageHide)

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
      window.removeEventListener('pagehide', onPageHide)
      peer.destroy()
    },
  }

  peer.on('connection', (conn) => {
    if (guest) {
      // Only the first guest gets in; anyone after is told the room is full, then closed once that is sent.
      conn.on('open', () => {
        send(conn, { type: 'roomFull' })
        conn.close({ flush: true })
      })
      return
    }
    guest = conn
    // A departed guest surfaces as `close` or `error`, sometimes both; only the first one counts.
    // A tab that vanishes without closing its channel only shows up as a failed connection, after ~15 s.
    const left = () => {
      if (guest !== conn) return
      guest = null
      const name = state.players.O?.name
      room.act({ type: 'leave' })
      if (name !== undefined) events.onGuestLeft(name)
    }
    conn.on('close', left)
    conn.on('error', left)
    conn.peerConnection.addEventListener('connectionstatechange', () => {
      if (conn.peerConnection?.connectionState === 'failed') left()
    })
    conn.on('data', (data) => {
      const msg = parseMessage(data)
      if (msg?.type === 'join') update(applyAction(state, { type: 'join', player: { name: msg.name, emoji: msg.emoji } }, 'O'))
      else if (msg?.type === 'move' || msg?.type === 'playAgain') update(applyAction(state, msg, 'O'))
      else return
      // Changed or not, the guest gets the current state; a rejected action is answered this way.
      send(conn, { type: 'state', state })
    })
  })

  return room
}
