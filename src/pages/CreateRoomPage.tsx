import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ProfileForm } from '../components/ProfileForm'
import type { Player } from '../games/tictactoe/types'
import { useCreateRoom } from '../room/useRoomSession'
import styles from './Page.module.css'

export function CreateRoomPage() {
  const createRoom = useCreateRoom()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function create(host: Player) {
    setBusy(true)
    setFailed(false)
    try {
      const room = await createRoom(host)
      navigate(`/tictactoe/${room.roomId}`)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Tic-Tac-Toe</h1>
      <ProfileForm submitLabel="Create room" busy={busy} onSubmit={create} />
      {failed && (
        <p className={styles.error} role="alert">
          Couldn't reach the connection server — try again
        </p>
      )}
    </main>
  )
}
