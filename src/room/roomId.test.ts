import { describe, expect, it } from 'vitest'
import { generateRoomId, hostPeerId, isRoomId } from './roomId'

const PEERJS_ID = /^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/

function fixedBytes(values: number[]) {
  let i = 0
  return (bytes: Uint8Array) => {
    for (let j = 0; j < bytes.length; j++) bytes[j] = values[i++ % values.length]
    return bytes
  }
}

describe('generateRoomId', () => {
  it('maps fixed bytes to 6 chars of [a-z0-9]', () => {
    expect(generateRoomId(fixedBytes([0, 1, 2, 25, 26, 35]))).toBe('abcz09')
  })

  it('wraps bytes into the 36-char alphabet', () => {
    expect(generateRoomId(fixedBytes([36, 37, 71, 72, 107, 251]))).toBe('ab9a99')
  })

  it('skips bytes that would bias the alphabet', () => {
    expect(generateRoomId(fixedBytes([255, 252, 0, 1, 2, 3, 4, 5]))).toBe('abcdef')
  })

  it('uses crypto randomness by default', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateRoomId()))
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]{6}$/)
    expect(ids.size).toBeGreaterThan(45)
  })
})

describe('hostPeerId', () => {
  it('prefixes the room ID', () => {
    expect(hostPeerId('abc123')).toBe('tictactoe-sdd-abc123')
  })

  it('matches the PeerJS ID regex', () => {
    expect(hostPeerId('abc123')).toMatch(PEERJS_ID)
    expect(hostPeerId(generateRoomId())).toMatch(PEERJS_ID)
  })
})

describe('isRoomId', () => {
  it('accepts 6 chars of [a-z0-9]', () => {
    expect(isRoomId('abc123')).toBe(true)
    expect(isRoomId('000000')).toBe(true)
    expect(isRoomId('zzzzzz')).toBe(true)
    expect(isRoomId(generateRoomId())).toBe(true)
  })

  it('rejects the wrong length', () => {
    expect(isRoomId('')).toBe(false)
    expect(isRoomId('abc12')).toBe(false)
    expect(isRoomId('abc1234')).toBe(false)
  })

  it('rejects characters outside [a-z0-9]', () => {
    expect(isRoomId('ABC123')).toBe(false)
    expect(isRoomId('abc-12')).toBe(false)
    expect(isRoomId('abc 12')).toBe(false)
    expect(isRoomId('abc12é')).toBe(false)
    expect(isRoomId('abc12\n')).toBe(false)
  })
})
