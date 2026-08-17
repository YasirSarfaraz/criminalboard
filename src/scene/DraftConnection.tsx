import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { connectionPoints } from './curve'

/**
 * The live line drawn while the user drags out of a node's connect ring.
 *
 * Deliberately styled as "not yet real": thin, dashed and desaturated until
 * it snaps to a valid target, at which point it brightens and thickens so the
 * drop is unmistakable before the user commits.
 */
export function DraftConnection() {
  const draft = useSessionStore((s) => s.draft)
  const nodes = useGraphStore((s) => s.nodes)

  const source = draft ? nodes[draft.sourceId] : undefined
  const target = draft?.targetId ? nodes[draft.targetId] : undefined

  const points = useMemo(() => {
    if (!source || !draft) return null
    const end = target ? target.position : draft.cursor
    return connectionPoints(source.position, end, 24)
  }, [draft, source, target])

  if (!points) return null

  const snapped = Boolean(target)

  return (
    <Line
      points={points}
      color={snapped ? '#7dd3fc' : '#64748b'}
      lineWidth={snapped ? 2.6 : 1.4}
      dashed={!snapped}
      dashSize={0.24}
      gapSize={0.18}
      transparent
      opacity={snapped ? 0.95 : 0.5}
      depthWrite={false}
      toneMapped={false}
    />
  )
}
