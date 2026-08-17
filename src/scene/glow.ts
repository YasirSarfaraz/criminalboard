import { CanvasTexture, SRGBColorSpace } from 'three'

/**
 * A soft radial falloff, generated once and shared by every node's glow sprite.
 *
 * This replaces a full-screen bloom pass. The tradeoff is deliberate: bloom
 * reacts to whatever happens to be bright, whereas a sprite glows exactly where
 * we say it does — which is what "restrained glow, only where attention is"
 * actually asks for. It is also one shared texture and one additive draw per
 * lit node, rather than a multi-pass composite of the entire frame.
 *
 * The falloff is deliberately not linear. A quartic ramp keeps the core bright
 * and lets the edge disappear into the void instead of ending on a visible disc.
 */
function createGlowCanvas(size = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const centre = size / 2
  const gradient = ctx.createRadialGradient(
    centre,
    centre,
    0,
    centre,
    centre,
    centre,
  )

  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    const alpha = Math.pow(1 - t, 4)
    gradient.addColorStop(t, `rgba(255,255,255,${alpha})`)
  }

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  return canvas
}

let cached: CanvasTexture | null = null

export function glowTexture(): CanvasTexture {
  if (!cached) {
    cached = new CanvasTexture(createGlowCanvas())
    cached.colorSpace = SRGBColorSpace
    cached.needsUpdate = true
  }
  return cached
}
