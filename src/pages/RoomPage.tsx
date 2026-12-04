import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Board } from '../components/Board'
import { Notice } from '../components/Notice'
import { PlayersHeader } from '../components/PlayersHeader'
import { ProfileForm } from '../components/ProfileForm'
import { StatusLine } from '../components/StatusLine'
import type { GameState, Mark, Player } from '../games/tictactoe/types'
import { canPlay, statusText } from '../games/tictactoe/view'
import type { HostRoom } from '../net/hostRoom'
import { joinRoom, type GuestRoom } from '../net/guestRoom'
import { isRoomId, roomLink } from '../room/roomId'
import { useHostRoom } from '../room/useRoomSession'
import styles from './Page.module.css'

const ROOM_NOT_FOUND = 'Room not found — it may have closed'
const ROOM_FULL = 'Room full — this game already has two players'

export function RoomPage() {
  const { roomId = '' } = useParams()
  const room = useHostRoom(roomId)
  return (
    <main>
      <h1>Tic-Tac-Toe</h1>
      {room ? (
        <HostView room={room} />
      ) : isRoomId(roomId) ? (
        <GuestView key={roomId} roomId={roomId} />
      ) : (
        // A malformed ID can't name a real room, so there is nothing to connect to.
        <Notice message={ROOM_NOT_FOUND} />
      )}
    </main>
  )
}

function HostView({ room }: { room: HostRoom }) {
  if (room.state.players.O === null) return <Waiting roomId={room.roomId} />
  return (
    <Game
      state={room.state}
      me="X"
      onPlay={(cell) => room.act({ type: 'move', cell })}
      onPlayAgain={() => room.act({ type: 'playAgain' })}
    />
  )
}

function Waiting({ roomId }: { roomId: string }) {
  const link = roomLink(roomId)
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <output className={styles.link}>{link}</output>
      <button className={styles.copy} type="button" onClick={copy}>
        Copy link
      </button>
      {copied && (
        <span className={styles.copied} role="status">
          Copied
        </span>
      )}
      <p className={styles.message}>Waiting for an opponent…</p>
    </>
  )
}

function GuestView({ roomId }: { roomId: string }) {
  const guestRef = useRef<GuestRoom | null>(null)
  const [phase, setPhase] = useState<'form' | 'connecting' | 'notFound' | 'full'>('form')
  const [state, setState] = useState<GameState | null>(null)

  useEffect(() => () => guestRef.current?.close(), [])

  function join(guest: Player) {
    setPhase('connecting')
    guestRef.current = joinRoom(roomId, guest, {
      onState: setState,
      onRoomNotFound: () => setPhase('notFound'),
      onRoomFull: () => setPhase('full'),
    })
  }

  if (state) {
    // No optimistic update: the board changes only when the host's next snapshot arrives.
    return (
      <Game
        state={state}
        me="O"
        onPlay={(cell) => guestRef.current?.send({ type: 'move', cell })}
        onPlayAgain={() => guestRef.current?.send({ type: 'playAgain' })}
      />
    )
  }
  if (phase === 'notFound') return <Notice message={ROOM_NOT_FOUND} />
  if (phase === 'full') return <Notice message={ROOM_FULL} />
  if (phase === 'connecting') return <p className={styles.message}>Connecting…</p>
  return <ProfileForm submitLabel="Join" onSubmit={join} />
}

type GameProps = {
  state: GameState
  me: Mark
  onPlay(cell: number): void
  onPlayAgain(): void
}

function Game({ state, me, onPlay, onPlayAgain }: GameProps) {
  const { result } = state
  return (
    <>
      <PlayersHeader players={state.players} />
      <StatusLine text={statusText(state, me)} />
      <Board
        board={state.board}
        highlight={result && result !== 'draw' ? result.line : undefined}
        canPlay={(cell) => canPlay(state, me, cell)}
        onPlay={onPlay}
      />
      {result !== null && (
        <button className={styles.playAgain} type="button" onClick={onPlayAgain}>
          Play again
        </button>
      )}
    </>
  )
}
