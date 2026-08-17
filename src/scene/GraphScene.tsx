import { useMemo } from 'react'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { useChronology, useEmphasis, usePath } from '@/store/selectors'
import { NodeCard } from './NodeCard'
import { ConnectionLine } from './ConnectionLine'
import { DraftConnection } from './DraftConnection'

/**
 * Renders the document.
 *
 * The emphasis set computed once here decides, for every node and every line,
 * whether it is lit, dimmed or neutral — which is what produces the "selection
 * pulls its network forward and pushes the rest into the dark" behaviour
 * without any component needing to know about the graph as a whole.
 */
export function GraphScene() {
  const nodes = useGraphStore((s) => s.nodes)
  const connections = useGraphStore((s) => s.connections)
  const groups = useGraphStore((s) => s.groups)

  const selectedIds = useSessionStore((s) => s.selectedIds)
  const highlightedId = useSessionStore((s) => s.highlightedId)
  const connectFrom = useSessionStore((s) => s.connectFrom)
  const hiddenTypes = useSessionStore((s) => s.hiddenTypes)
  const selectedConnectionId = useSessionStore((s) => s.selectedConnectionId)

  const emphasis = useEmphasis()
  const path = usePath()
  const chronology = useChronology()

  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  const hidden = useMemo(() => new Set(hiddenTypes), [hiddenTypes])
  const pathSet = useMemo(() => new Set(path), [path])

  /** Consecutive pairs along a traced path, so its edges can be lit too. */
  const pathEdges = useMemo(() => {
    const pairs = new Set<string>()
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]
      const b = path[i + 1]
      if (a && b) {
        pairs.add(`${a}|${b}`)
        pairs.add(`${b}|${a}`)
      }
    }
    return pairs
  }, [path])

  const visible = useMemo(
    () => Object.values(nodes).filter((n) => !hidden.has(n.type)),
    [hidden, nodes],
  )

  const visibleIds = useMemo(
    () => new Set(visible.map((n) => n.id)),
    [visible],
  )

  const emphasisOf = (id: string): 'none' | 'lit' | 'dim' => {
    if (!emphasis) return 'none'
    return emphasis.has(id) ? 'lit' : 'dim'
  }

  const connectionList = useMemo(
    () => Object.values(connections),
    [connections],
  )

  return (
    <group>
      {connectionList.map((connection) => {
        const source = nodes[connection.sourceNodeId]
        const target = nodes[connection.targetNodeId]
        if (!source || !target) return null

        // Hiding a type hides the edges that depend on it, or the board fills
        // with lines running to nothing.
        if (!visibleIds.has(source.id) || !visibleIds.has(target.id)) return null

        const onPath = pathEdges.has(`${source.id}|${target.id}`)

        // A connection is lit only when both ends are — a half-lit edge reads
        // as noise rather than as part of the highlighted network.
        const lit =
          onPath ||
          (emphasisOf(source.id) === 'lit' && emphasisOf(target.id) === 'lit')
        const dim =
          !onPath &&
          emphasis !== null &&
          (emphasisOf(source.id) === 'dim' || emphasisOf(target.id) === 'dim')

        return (
          <ConnectionLine
            key={connection.id}
            connection={connection}
            source={source}
            target={target}
            emphasis={lit ? 'lit' : dim ? 'dim' : 'none'}
            onPath={onPath}
            selected={selectedConnectionId === connection.id}
          />
        )
      })}

      {visible.map((node) => (
        <NodeCard
          key={node.id}
          node={node}
          selected={selected.has(node.id)}
          emphasis={emphasisOf(node.id)}
          groupColor={node.groupId ? groups[node.groupId]?.color : undefined}
          step={chronology.get(node.id)}
          highlighted={highlightedId === node.id || pathSet.has(node.id)}
          connectSource={connectFrom === node.id}
          connectCandidate={Boolean(connectFrom) && connectFrom !== node.id}
        />
      ))}

      <DraftConnection />
    </group>
  )
}
