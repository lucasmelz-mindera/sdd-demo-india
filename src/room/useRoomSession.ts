import { createContext, useContext } from 'react'
import type { Player } from '../games/tictactoe/types'
import type { HostRoom } from '../net/hostRoom'

export type RoomSessionValue = {
  room: HostRoom | null
  /** Name of the last guest who left the current room, if any. */
  guestLeft: string | null
  createRoom(host: Player): Promise<HostRoom>
}

export const RoomSessionContext = createContext<RoomSessionValue | null>(null)

function useRoomSession(): RoomSessionValue {
  const session = useContext(RoomSessionContext)
  if (!session) throw new Error('useRoomSession needs a RoomSessionProvider')
  return session
}

export function useCreateRoom() {
  return useRoomSession().createRoom
}

/** The room this tab hosts, or `null` when it does not host `roomId` (so it joins as a guest). */
export function useHostRoom(roomId: string | undefined): HostRoom | null {
  const { room } = useRoomSession()
  return room && room.roomId === roomId ? room : null
}

/** The name of the last guest to leave the room this tab hosts, or `null`. */
export function useGuestLeft(roomId: string | undefined): string | null {
  const { room, guestLeft } = useRoomSession()
  return room && room.roomId === roomId ? guestLeft : null
}
