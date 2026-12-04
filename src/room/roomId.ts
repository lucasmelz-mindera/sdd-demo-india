const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'
const ROOM_ID_LENGTH = 6
// Largest multiple of 36 that fits in a byte; bytes at or above it are skipped so every char is equally likely.
const UNBIASED_LIMIT = 256 - (256 % ALPHABET.length)

export type RandomBytes = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array

const cryptoBytes: RandomBytes = (bytes) => crypto.getRandomValues(bytes)

export function generateRoomId(randomBytes: RandomBytes = cryptoBytes): string {
  let id = ''
  while (id.length < ROOM_ID_LENGTH) {
    for (const byte of randomBytes(new Uint8Array(ROOM_ID_LENGTH))) {
      if (byte < UNBIASED_LIMIT && id.length < ROOM_ID_LENGTH) id += ALPHABET[byte % ALPHABET.length]
    }
  }
  return id
}

const ROOM_ID = /^[a-z0-9]{6}$/

/** A link whose room ID fails this is "Room not found" without ever connecting. */
export function isRoomId(s: string): boolean {
  return ROOM_ID.test(s)
}

export function hostPeerId(roomId: string): string {
  return `tictactoe-sdd-${roomId}`
}

export function roomLink(roomId: string, origin: string = location.origin): string {
  return `${origin}${import.meta.env.BASE_URL}#/tictactoe/${roomId}`
}
