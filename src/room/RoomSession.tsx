import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Player } from '../games/tictactoe/types'
import { createHostRoom, type HostRoom } from '../net/hostRoom'
import { RoomSessionContext } from './useRoomSession'

/** Holds the host's room in memory only, so a refreshed tab is no longer the host. */
export function RoomSessionProvider({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState<HostRoom | null>(null)
  const [guestLeft, setGuestLeft] = useState<string | null>(null)
  const roomRef = useRef<HostRoom | null>(null)

  const createRoom = useCallback(async (host: Player) => {
    const created = await createHostRoom(host, {
      // A fresh object per change re-renders the room page; act() and close() keep their closures.
      onState: (state) =>
        setRoom((current) => (current?.roomId === created.roomId ? { ...current, state } : current)),
      onGuestLeft: (name) => {
        if (roomRef.current?.roomId === created.roomId) setGuestLeft(name)
      },
    })
    roomRef.current?.close()
    roomRef.current = created
    setRoom(created)
    setGuestLeft(null)
    return created
  }, [])

  const value = useMemo(() => ({ room, guestLeft, createRoom }), [room, guestLeft, createRoom])
  return <RoomSessionContext.Provider value={value}>{children}</RoomSessionContext.Provider>
}
