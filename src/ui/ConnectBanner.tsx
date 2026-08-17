import type { ReactNode } from 'react'
import { Link2, X } from 'lucide-react'
import { colorFor } from '@/core/nodeTypes'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { usePath } from '@/store/selectors'
import { TypeDot } from './primitives'

/**
 * The state readout for click-to-connect.
 *
 * A mode the user cannot see is a trap, so while one is armed the interface
 * says so plainly, names the node it started from, and shows the way out.
 */
export function ConnectBanner() {
  const connectFrom = useSessionStore((s) => s.connectFrom)
  const cancelConnect = useSessionStore((s) => s.cancelConnect)
  const nodes = useGraphStore((s) => s.nodes)

  const source = connectFrom ? nodes[connectFrom] : undefined
  if (!source) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center">
      <div className="void-panel animate-rise pointer-events-auto flex items-center gap-3 rounded-full py-2 pl-3.5 pr-2">
        <Link2 size={14} className="text-accent" />

        <span className="flex items-center gap-2 text-[12.5px] text-mist-300">
          Connecting from
          <span className="flex items-center gap-1.5 text-mist-100">
            <TypeDot color={colorFor(source.type, source.color)} size={6} />
            {source.title || 'Untitled'}
          </span>
        </span>

        <span className="text-[11px] text-mist-500">
          click a node to link it
        </span>

        <button
          type="button"
          onClick={cancelConnect}
          aria-label="Cancel connecting"
          className="grid h-6 w-6 place-items-center rounded-full text-mist-500 transition-colors hover:bg-white/8 hover:text-mist-100"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}

/**
 * The answer to "how are these two connected", shown whenever exactly two
 * nodes are selected. Appears without being asked for, because that selection
 * *is* the question.
 */
export function PathBanner() {
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const pathEnabled = useSessionStore((s) => s.pathEnabled)
  const select = useSessionStore((s) => s.select)
  const nodes = useGraphStore((s) => s.nodes)
  const connectFrom = useSessionStore((s) => s.connectFrom)

  const path = usePath()

  if (!pathEnabled || connectFrom || selectedIds.length !== 2) return null

  const [a, b] = selectedIds
  const from = a ? nodes[a] : undefined
  const to = b ? nodes[b] : undefined
  if (!from || !to) return null

  if (path.length === 0) {
    return (
      <Shell>
        <span className="text-[12.5px] text-mist-300">
          No path between{' '}
          <span className="text-mist-100">{from.title}</span> and{' '}
          <span className="text-mist-100">{to.title}</span>
        </span>
      </Shell>
    )
  }

  return (
    <Shell>
      <span className="shrink-0 text-[11px] uppercase tracking-[0.12em] text-mist-500">
        {path.length - 1} step{path.length - 1 === 1 ? '' : 's'}
      </span>

      <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto">
        {path.map((id, i) => {
          const node = nodes[id]
          if (!node) return null
          return (
            <span key={id} className="flex shrink-0 items-center gap-1.5">
              {i > 0 && <span className="text-mist-500/60">→</span>}
              <button
                type="button"
                onClick={() => select(id)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded px-1 py-0.5 text-[12px] text-mist-300 transition-colors hover:bg-white/8 hover:text-mist-100"
              >
                <TypeDot color={colorFor(node.type, node.color)} size={5} />
                {node.title || 'Untitled'}
              </button>
            </span>
          )
        })}
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
      <div className="void-panel animate-rise pointer-events-auto flex max-w-[min(760px,100%)] items-center gap-3 rounded-full px-4 py-2">
        {children}
      </div>
    </div>
  )
}
