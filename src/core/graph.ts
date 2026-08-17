import type { Connection, RelationshipType, VoidNode, Vec3 } from './types'

/**
 * Pure graph utilities. No React, no three.js — everything here is testable
 * in isolation and reused by both the scene and the UI.
 */

/** Undirected adjacency. Relationship direction matters for rendering, not reach. */
export function buildAdjacency(
  connections: Record<string, Connection>,
): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>()

  const link = (a: string, b: string) => {
    let set = adjacency.get(a)
    if (!set) {
      set = new Set<string>()
      adjacency.set(a, set)
    }
    set.add(b)
  }

  for (const connection of Object.values(connections)) {
    link(connection.sourceNodeId, connection.targetNodeId)
    link(connection.targetNodeId, connection.sourceNodeId)
  }

  return adjacency
}

/** Direct neighbours of `nodeId`, excluding the node itself. */
export function neighboursOf(
  nodeId: string,
  adjacency: Map<string, Set<string>>,
): Set<string> {
  return new Set(adjacency.get(nodeId) ?? [])
}

/**
 * Every node within `depth` hops. Used by focus mode, which shows a node's
 * surrounding network rather than only its immediate neighbours.
 */
export function neighbourhood(
  nodeIds: Iterable<string>,
  adjacency: Map<string, Set<string>>,
  depth = 1,
): Set<string> {
  const visited = new Set<string>(nodeIds)
  let frontier = [...visited]

  for (let hop = 0; hop < depth; hop++) {
    const next: string[] = []

    for (const id of frontier) {
      for (const neighbour of adjacency.get(id) ?? []) {
        if (!visited.has(neighbour)) {
          visited.add(neighbour)
          next.push(neighbour)
        }
      }
    }

    if (next.length === 0) break
    frontier = next
  }

  return visited
}

export function connectionsFor(
  nodeId: string,
  connections: Record<string, Connection>,
): Connection[] {
  return Object.values(connections).filter(
    (c) => c.sourceNodeId === nodeId || c.targetNodeId === nodeId,
  )
}

export function degreeOf(
  nodeId: string,
  adjacency: Map<string, Set<string>>,
): number {
  return adjacency.get(nodeId)?.size ?? 0
}

/**
 * True when these two nodes are already joined, in either direction.
 *
 * Pass `type` to ask the narrower question. Two nodes may legitimately hold
 * several *different* relationships — a person can both know and contradict
 * another — but the same one twice is always a misclick, and duplicates stack
 * into an unreadable smear because their curves are computed identically.
 */
export function connectionExists(
  connections: Record<string, Connection>,
  a: string,
  b: string,
  type?: RelationshipType,
): boolean {
  return Object.values(connections).some(
    (c) =>
      (type === undefined || c.relationshipType === type) &&
      ((c.sourceNodeId === a && c.targetNodeId === b) ||
        (c.sourceNodeId === b && c.targetNodeId === a)),
  )
}

/** Removing a node must remove its edges too, or the graph leaks danglers. */
export function danglingConnectionIds(
  nodeIds: Set<string>,
  connections: Record<string, Connection>,
): string[] {
  return Object.values(connections)
    .filter(
      (c) => nodeIds.has(c.sourceNodeId) || nodeIds.has(c.targetNodeId),
    )
    .map((c) => c.id)
}

/**
 * Shortest chain of nodes linking `from` to `to`, inclusive of both ends.
 * Empty when they are not connected at all.
 *
 * This is the one genuinely investigative primitive in here: "how is this
 * person connected to that company" is the question a board exists to answer,
 * and tracing it by eye across a dense graph is exactly what people get wrong.
 * Breadth-first, so the answer is the fewest hops rather than merely *a* route.
 */
export function shortestPath(
  from: string,
  to: string,
  adjacency: Map<string, Set<string>>,
): string[] {
  if (from === to) return [from]

  const previous = new Map<string, string>([[from, from]])
  let frontier = [from]

  while (frontier.length > 0) {
    const next: string[] = []

    for (const id of frontier) {
      for (const neighbour of adjacency.get(id) ?? []) {
        if (previous.has(neighbour)) continue
        previous.set(neighbour, id)

        if (neighbour === to) {
          const path = [to]
          let cursor = to
          while (cursor !== from) {
            cursor = previous.get(cursor) as string
            path.push(cursor)
          }
          return path.reverse()
        }

        next.push(neighbour)
      }
    }

    frontier = next
  }

  return []
}

export interface Bounds {
  center: Vec3
  radius: number
}

/** Bounding sphere of a node set — drives "frame all" and focus framing. */
export function boundsOf(nodes: VoidNode[]): Bounds {
  if (nodes.length === 0) {
    return { center: [0, 0, 0], radius: 12 }
  }

  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity

  for (const node of nodes) {
    const [x, y, z] = node.position
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    minZ = Math.min(minZ, z)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    maxZ = Math.max(maxZ, z)
  }

  const center: Vec3 = [
    (minX + maxX) / 2,
    (minY + maxY) / 2,
    (minZ + maxZ) / 2,
  ]

  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ)

  // Floor the radius so a single node, or a tight cluster, does not pull the
  // camera uncomfortably close.
  return { center, radius: Math.max(span / 2, 4) }
}

/**
 * How far back the camera must stand to fit a set of cards.
 *
 * A single bounding radius is the wrong input: the board is wide and flat, and
 * the screen is wider than it is tall, so fitting a sphere either pushes the
 * camera much too far back or crops the top and bottom. Width and height are
 * solved separately against the frustum and the larger wins.
 */
export function frameDistance(
  nodes: VoidNode[],
  fovDegrees: number,
  aspect: number,
  margin = 1.12,
): number {
  if (nodes.length === 0) return 30

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (const node of nodes) {
    const [x, y] = node.position
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }

  // Cards have real size; framing their centres crops them in half.
  const pad = 5
  const halfHeight = Math.max((maxY - minY) / 2 + pad, 4)
  const halfWidth = Math.max((maxX - minX) / 2 + pad, 4)

  const halfFov = (fovDegrees * Math.PI) / 360
  const fitVertical = halfHeight / Math.tan(halfFov)
  const fitHorizontal = halfWidth / (Math.tan(halfFov) * Math.max(aspect, 0.1))

  return Math.max(fitVertical, fitHorizontal) * margin
}

export function nodesFromIds(
  ids: Iterable<string>,
  nodes: Record<string, VoidNode>,
): VoidNode[] {
  const out: VoidNode[] = []
  for (const id of ids) {
    const node = nodes[id]
    if (node) out.push(node)
  }
  return out
}

/**
 * A free position near `origin` that does not overlap existing nodes.
 * Used when creating a node and when duplicating one, so new geometry never
 * spawns exactly on top of old geometry.
 */
export function findFreePosition(
  origin: Vec3,
  nodes: Record<string, VoidNode>,
  /** Roughly two card heights, so a new card never lands on top of another. */
  minDistance = 8,
): Vec3 {
  const existing = Object.values(nodes)
  const candidate: Vec3 = [...origin]

  const isFree = (p: Vec3) =>
    existing.every((n) => {
      const dx = n.position[0] - p[0]
      const dy = n.position[1] - p[1]
      const dz = n.position[2] - p[2]
      return dx * dx + dy * dy + dz * dz >= minDistance * minDistance
    })

  if (isFree(candidate)) return candidate

  // Spiral outward on a golden-angle sphere until something is free.
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 1; i <= 128; i++) {
    const radius = minDistance * (1 + i * 0.12)
    const theta = i * golden
    const phi = Math.acos(1 - (2 * (i % 32)) / 32)

    const probe: Vec3 = [
      origin[0] + radius * Math.sin(phi) * Math.cos(theta),
      origin[1] + radius * Math.cos(phi) * 0.5,
      origin[2] + radius * Math.sin(phi) * Math.sin(theta),
    ]

    if (isFree(probe)) return probe
  }

  return candidate
}
