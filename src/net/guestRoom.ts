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
  /** The host's connection closed after the game started; there is no reconnect. */
  onHostLeft(name: string): void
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
  let ended = false

  // A closing or refreshing tab closes its connection on purpose, so the host hears about it at once.
  const onPageHide = () => peer.destroy()
  window.addEventListener('pagehide', onPageHide)

  /** Ends the room once, so our own close() or a later event doesn't report it again. */
  const end = (report: () => void) => {
    if (ended) return
    ended = true
    window.removeEventListener('pagehide', onPageHide)
    peer.destroy()
    report()
  }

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
        end(() => events.onRoomFull())
        return
      }
      if (msg?.type !== 'state' || !isNewerState(latest, msg.state)) return
      latest = msg.state
      events.onState(msg.state)
    })
    // A departed host surfaces as `close` or `error`, or, if its tab vanished without closing the channel,
    // as a failed connection after ~15 s. Before the first state it's not a room we were in yet.
    const hostLeft = () => {
      const host = latest?.players.X
      if (host) end(() => events.onHostLeft(host.name))
    }
    c.on('close', hostLeft)
    c.on('error', hostLeft)
    c.peerConnection.addEventListener('connectionstatechange', () => {
      if (c.peerConnection?.connectionState === 'failed') hostLeft()
    })
  })

  peer.on('error', (error) => {
    if (error.type !== 'peer-unavailable') return
    end(() => events.onRoomNotFound())
  })

  return {
    send(msg) {
      if (conn?.open) void conn.send(msg)
    },
    close() {
      end(() => {})
    },
  }
}
