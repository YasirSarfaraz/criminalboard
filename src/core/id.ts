const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

/**
 * Short, URL-safe, collision-resistant enough for a single-user local graph.
 * Uses crypto when available and degrades gracefully in exotic runtimes.
 */
export function createId(prefix = ''): string {
  const bytes = new Uint8Array(12)

  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }

  let out = ''
  for (const byte of bytes) {
    out += ALPHABET[byte % ALPHABET.length]
  }

  return prefix ? `${prefix}_${out}` : out
}

export const nowISO = (): string => new Date().toISOString()
