import { useMemo, useState } from 'react'
import { Filter, X } from 'lucide-react'
import { descriptorFor } from '@/core/nodeTypes'
import type { NodeType } from '@/core/types'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { TypeDot } from './primitives'

/**
 * Type filtering.
 *
 * The single most useful thing you can do to a crowded board is take most of
 * it away — "show me only the people", "hide the tasks". Only types actually
 * present are offered, so the control stays as small as the case is.
 */
export function FilterBar() {
  const nodes = useGraphStore((s) => s.nodes)
  const hiddenTypes = useSessionStore((s) => s.hiddenTypes)
  const toggleType = useSessionStore((s) => s.toggleType)
  const showAllTypes = useSessionStore((s) => s.showAllTypes)

  const [open, setOpen] = useState(false)

  const present = useMemo(() => {
    const counts = new Map<NodeType, number>()
    for (const node of Object.values(nodes)) {
      counts.set(node.type, (counts.get(node.type) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [nodes])

  if (present.length <= 1) return null

  const hiddenCount = hiddenTypes.length

  return (
    // Clear of the case rail on the left.
    <div className="pointer-events-auto absolute bottom-4 left-[284px] z-20">
      {open && (
        <div className="void-panel animate-rise mb-2 w-[220px] rounded-xl p-1.5">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
              Show
            </span>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={showAllTypes}
                className="text-[11px] text-accent/80 transition-colors hover:text-accent"
              >
                all
              </button>
            )}
          </div>

          {present.map(([type, count]) => {
            const descriptor = descriptorFor(type)
            const visible = !hiddenTypes.includes(type)

            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleType(type)}
                className={[
                  'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors',
                  visible
                    ? 'text-mist-200 hover:bg-white/6'
                    : 'text-mist-500 hover:bg-white/4',
                ].join(' ')}
              >
                <span
                  className="transition-opacity"
                  style={{ opacity: visible ? 1 : 0.25 }}
                >
                  <TypeDot color={descriptor.color} size={7} />
                </span>
                <span className="flex-1">{descriptor.label}</span>
                <span className="text-[11px] tabular-nums text-mist-500">
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={[
          'void-panel flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] transition-colors',
          hiddenCount > 0
            ? 'text-accent'
            : 'text-mist-300 hover:text-mist-100',
        ].join(' ')}
      >
        {hiddenCount > 0 ? <X size={13} /> : <Filter size={13} />}
        {hiddenCount > 0 ? `${hiddenCount} type hidden` : 'Filter'}
      </button>
    </div>
  )
}
