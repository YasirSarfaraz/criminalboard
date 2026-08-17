import { useMemo } from 'react'
import { buildAdjacency, neighbourhood, shortestPath } from '@/core/graph'
import { buildSearchIndex } from '@/core/search'
import { useGraphStore } from './useGraphStore'
import { useSessionStore } from './useSessionStore'

/**
 * Derived views over the two stores.
 *
 * Everything here is memoized against store *references* rather than deep
 * equality — the graph store uses immer, so any mutation produces a new object
 * identity and a stale memo is impossible.
 */

export function useAdjacency() {
  const connections = useGraphStore((s) => s.connections)
  return useMemo(() => buildAdjacency(connections), [connections])
}

export function useSearchIndex() {
  const nodes = useGraphStore((s) => s.nodes)
  return useMemo(() => buildSearchIndex(Object.values(nodes)), [nodes])
}

/**
 * The set of nodes that should stay visually prominent.
 *
 * `null` means "no emphasis is active" — every node renders at full presence.
 * A non-null set means everything outside it dims back into the void.
 */
export function useEmphasis(): Set<string> | null {
  const adjacency = useAdjacency()
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const focusedId = useSessionStore((s) => s.focusedId)
  const path = usePath()

  return useMemo(() => {
    // A traced path overrides everything: while the user is reading a chain,
    // nothing outside that chain should compete for attention.
    if (path.length > 0) return new Set(path)
    // Focus mode reaches two hops out, so a node's wider network is legible.
    if (focusedId) return neighbourhood([focusedId], adjacency, 2)
    if (selectedIds.length === 0) return null
    return neighbourhood(selectedIds, adjacency, 1)
  }, [adjacency, focusedId, path, selectedIds])
}

/**
 * The chain linking exactly two selected nodes.
 *
 * Selecting a pair is the natural way to ask "how are these two connected",
 * so the answer appears without a mode or a button.
 */
export function usePath(): string[] {
  const adjacency = useAdjacency()
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const pathEnabled = useSessionStore((s) => s.pathEnabled)

  return useMemo(() => {
    if (!pathEnabled || selectedIds.length !== 2) return []
    const [a, b] = selectedIds
    if (!a || !b) return []
    return shortestPath(a, b, adjacency)
  }, [adjacency, pathEnabled, selectedIds])
}

export function useSelectedNode() {
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const nodes = useGraphStore((s) => s.nodes)

  const soleId = selectedIds.length === 1 ? selectedIds[0] : undefined
  return soleId ? nodes[soleId] : undefined
}

/**
 * Chronological order of everything that carries a date.
 *
 * A board tells you what is connected but not what happened first, and "where
 * does this start" is the question an investigator actually opens with. Dated
 * cards get a step number so the sequence is legible without reading a single
 * date — and cards sharing a date share a number, because they happened
 * together.
 */
export function useChronology(): Map<string, number> {
  const nodes = useGraphStore((s) => s.nodes)

  return useMemo(() => {
    const dated = Object.values(nodes)
      .filter((n) => Boolean(n.date))
      .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))

    const order = new Map<string, number>()
    let step = 0
    let previous: string | null = null

    for (const node of dated) {
      const day = (node.date ?? '').slice(0, 10)
      if (day !== previous) {
        step += 1
        previous = day
      }
      order.set(node.id, step)
    }

    return order
  }, [nodes])
}

export function useNodeIds() {
  const nodes = useGraphStore((s) => s.nodes)
  return useMemo(() => Object.keys(nodes), [nodes])
}

export function useConnectionIds() {
  const connections = useGraphStore((s) => s.connections)
  return useMemo(() => Object.keys(connections), [connections])
}
