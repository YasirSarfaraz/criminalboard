import type { Connection, VoidNode } from './types'
import { descriptorFor } from './nodeTypes'

/**
 * Arranging the wall so it can actually be read.
 *
 * The failure this exists to fix: cards grouped by *category* put connected
 * things far apart, so every string had to cross the whole board, pass behind
 * five unrelated cards, and drop its label in open space where it belonged to
 * nothing. A board like that shows you a network and tells you nothing.
 *
 * The rule that makes a link diagram legible is simply that **connected things
 * are near each other**, so this is a force simulation: edges pull, everything
 * repels, and cards refuse to overlap. Standard Fruchterman–Reingold with a
 * collision pass, run to convergence up front rather than animated — an
 * evidence board should be *arranged*, not perpetually drifting.
 *
 * It stays on the plane. Cards billboard toward the viewer, so depth buys no
 * information and costs legibility.
 */

/** Deterministic PRNG, so the same graph always lands the same way. */
function makeRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Particle {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  /** Half-width and half-height of the card, for collision. */
  hw: number
  hh: number
}

export interface LayoutOptions {
  /** Target gap between unconnected cards. */
  spacing?: number
  iterations?: number
  seed?: number
}

/**
 * Card footprint in world units.
 *
 * Kept in step with `scene/cardMetrics.ts` deliberately: when the layout
 * solver and the renderer disagreed about card size, cards overlapped and
 * connectors disappeared underneath them.
 */
export function cardExtent(node: VoidNode): { hw: number; hh: number } {
  const w = descriptorFor(node.type).size * 2.6 * node.scale
  // photo 0.60w + plate 0.52w + strip 0.13w
  const h = w * 1.25
  return { hw: w / 2, hh: h / 2 }
}

export function layoutGraph(
  nodes: VoidNode[],
  connections: Connection[],
  options: LayoutOptions = {},
): Map<string, [number, number, number]> {
  const { spacing = 2.8, iterations = 600, seed = 7 } = options
  const random = makeRandom(seed)

  if (nodes.length === 0) return new Map()

  // Seed on a circle rather than at random: a ring has no initial clumps for
  // the simulation to spend its early, hottest iterations untangling.
  const particles: Particle[] = nodes.map((node, i) => {
    const angle = (i / nodes.length) * Math.PI * 2
    const radius = 6 + nodes.length * 1.1
    const { hw, hh } = cardExtent(node)
    return {
      id: node.id,
      x: Math.cos(angle) * radius + (random() - 0.5) * 2,
      y: Math.sin(angle) * radius + (random() - 0.5) * 2,
      vx: 0,
      vy: 0,
      hw,
      hh,
    }
  })

  const index = new Map(particles.map((p, i) => [p.id, i]))

  const edges = connections.flatMap((c) => {
    const a = index.get(c.sourceNodeId)
    const b = index.get(c.targetNodeId)
    return a === undefined || b === undefined ? [] : [[a, b] as const]
  })

  // Ideal edge length: long enough to clear two cards and leave room for the
  // label that sits at the midpoint.
  const ideal =
    (particles.reduce((sum, p) => sum + Math.max(p.hw, p.hh), 0) /
      particles.length) *
      1.15 +
    spacing

  const degree = new Array<number>(particles.length).fill(0)
  for (const [i, j] of edges) {
    degree[i] = (degree[i] ?? 0) + 1
    degree[j] = (degree[j] ?? 0) + 1
  }

  let temperature = ideal * 1.6

  for (let step = 0; step < iterations; step++) {
    for (const p of particles) {
      p.vx = 0
      p.vy = 0
    }

    // Repulsion between every pair.
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i]
      if (!a) continue

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j]
        if (!b) continue

        let dx = a.x - b.x
        let dy = a.y - b.y
        let distance = Math.hypot(dx, dy)

        if (distance < 0.01) {
          dx = (random() - 0.5) * 0.1
          dy = (random() - 0.5) * 0.1
          distance = 0.01
        }

        const force = (ideal * ideal) / distance
        const nx = (dx / distance) * force
        const ny = (dy / distance) * force

        a.vx += nx
        a.vy += ny
        b.vx -= nx
        b.vy -= ny
      }
    }

    // Attraction along edges.
    for (const [i, j] of edges) {
      const a = particles[i]
      const b = particles[j]
      if (!a || !b) continue

      const dx = a.x - b.x
      const dy = a.y - b.y
      const distance = Math.max(Math.hypot(dx, dy), 0.01)
      const force = (distance * distance) / ideal

      const nx = (dx / distance) * force
      const ny = (dy / distance) * force

      a.vx -= nx
      a.vy -= ny
      b.vx += nx
      b.vy += ny
    }

    /*
      Pull toward the origin. This is what keeps the board compact: without a
      firm gravity, chains of connected cards stretch into long tails, the
      board becomes far wider than the screen, and fitting it all on means
      standing so far back that nothing can be read. Squarer is legible.
    */
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      if (!p) continue
      // Nothing pulls an unconnected card back, so repulsion alone sends it to
      // the far edge of the board and the camera has to zoom out to find it.
      // Islands get held closer to the centre in proportion to how isolated
      // they are.
      const pull = 0.055 * (1 + 2.4 / (1 + (degree[i] ?? 0)))

      // Anisotropic on purpose. Equal pull in both axes lets a chain of linked
      // cards settle into a tall column, which is the worst possible shape for
      // a wide screen — fitting it means zooming out until nothing is legible.
      // Pulling harder vertically flattens the board toward the viewport.
      p.vx -= p.x * pull * 0.5
      p.vy -= p.y * pull * 1.9
    }

    // Displace, capped by the cooling temperature.
    for (const p of particles) {
      const speed = Math.hypot(p.vx, p.vy)
      if (speed < 0.0001) continue
      const capped = Math.min(speed, temperature)
      p.x += (p.vx / speed) * capped
      p.y += (p.vy / speed) * capped
    }

    temperature = Math.max(temperature * 0.985, 0.05)

    // Separate overlapping cards. Rectangular, not circular — these are tall
    // cards, and a circle approximation leaves them visibly interpenetrating.
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]
        if (!a) continue

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]
          if (!b) continue

          const dx = b.x - a.x
          const dy = b.y - a.y
          const overlapX = a.hw + b.hw + spacing - Math.abs(dx)
          const overlapY = a.hh + b.hh + spacing * 0.6 - Math.abs(dy)

          if (overlapX <= 0 || overlapY <= 0) continue

          // Push apart along whichever axis needs the least movement.
          if (overlapX < overlapY) {
            const shift = (overlapX / 2) * (dx < 0 ? -1 : 1)
            a.x -= shift
            b.x += shift
          } else {
            const shift = (overlapY / 2) * (dy < 0 ? -1 : 1)
            a.y -= shift
            b.y += shift
          }
        }
      }
    }
  }

  // Centre the finished arrangement on the origin.
  const xs = particles.map((p) => p.x)
  const ys = particles.map((p) => p.y)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2

  return new Map(
    particles.map((p) => [p.id, [p.x - cx, p.y - cy, 0] as [number, number, number]]),
  )
}
