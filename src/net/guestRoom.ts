import { Peer, type DataConnection } from 'peerjs'
import { isNewerState, parseMessage } from '../games/tictactoe/protocol'
import type { GameState, Message, Player } from '../games/tictactoe/types'
import { hostPeerId } from '../room/roomId'

export type GuestRoomEvents = {
  onState(state: GameState): void
  /** No host holds the room's peer ID; PeerJS reports `peer-unavailable` after about 5 s. */
  onRoomNotFound(): void
  /** The host already has a guest. */
  onRoomFull(): void
}

export type GuestRoom = {
  send(msg: Extract<Message, { type: 'move' } | { type: 'playAgain' }>): void
  close(): void
}

/** Connects to the room's host. The guest never changes state itself; it only renders the host's snapshots. */
export function joinRoom(roomId: string, guest: Player, events: GuestRoomEvents): GuestRoom {
  const peer = new Peer()
  let conn: DataConnection | null = null
  let latest: GameState | null = null

  peer.once('open', () => {
    const c = peer.connect(hostPeerId(roomId), { reliable: true, serialization: 'json' })
    conn = c
    c.on('open', () => {
      const join: Message = { type: 'join', name: guest.name, emoji: guest.emoji }
      void c.send(join)
    })
    c.on('data', (data) => {
      const msg = parseMessage(data)
      if (msg?.type === 'roomFull') {
        peer.destroy()
        events.onRoomFull()
        return
      }
      if (msg?.type !== 'state' || !isNewerState(latest, msg.state)) return
      latest = msg.state
      events.onState(msg.state)
    })
  })

  peer.on('error', (error) => {
    if (error.type !== 'peer-unavailable') return
    peer.destroy()
    events.onRoomNotFound()
  })

  return {
    send(msg) {
      if (conn?.open) void conn.send(msg)
    },
    close() {
      peer.destroy()
    },
  }
}
