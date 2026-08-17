import { useMemo, useState } from 'react'
import { ChevronDown, Plus, Search } from 'lucide-react'
import { NODE_TYPES } from '@/core/types'
import type { NodeFlag, NodeType, VoidNode } from '@/core/types'
import { colorFor, descriptorFor } from '@/core/nodeTypes'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'
import { useGraphStore } from '@/store/useGraphStore'

/**
 * The case navigator.
 *
 * The canvas is for seeing how things relate; this is for finding them. Past
 * about thirty entities the board stops being a viable index — you cannot scan
 * a spatial layout for "the witness whose name began with B" — so the rail
 * carries a flat, grouped, searchable list of everything in the case.
 *
 * Groups follow the entity type, ordered by how many there are, so whatever
 * the case is actually made of rises to the top.
 */

const FLAG_STYLE: Record<NodeFlag, { label: string; className: string }> = {
  key: { label: 'KEY', className: 'text-amber-300/90 bg-amber-400/12' },
  lead: { label: 'LEAD', className: 'text-sky-300/90 bg-sky-400/12' },
  missing: { label: 'MISSING', className: 'text-rose-300/90 bg-rose-400/12' },
  pending: { label: 'PENDING', className: 'text-mist-300 bg-white/8' },
}

export function CaseRail() {
  const nodes = useGraphStore((s) => s.nodes)
  const workspaceName = useGraphStore((s) => s.workspaceName)

  const selectedIds = useSessionStore((s) => s.selectedIds)
  const select = useSessionStore((s) => s.select)
  const flyTo = useSessionStore((s) => s.flyTo)
  const highlight = useSessionStore((s) => s.highlight)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)

  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const buckets = new Map<NodeType, VoidNode[]>()

    for (const node of Object.values(nodes)) {
      if (node.proposed) continue
      if (q) {
        const haystack = `${node.title} ${node.description} ${node.tags.join(' ')}`
        if (!haystack.toLowerCase().includes(q)) continue
      }
      const list = buckets.get(node.type) ?? []
      list.push(node)
      buckets.set(node.type, list)
    }

    return NODE_TYPES.flatMap((type) => {
      const list = buckets.get(type)
      if (!list || list.length === 0) return []
      list.sort((a, b) => a.title.localeCompare(b.title))
      return [{ type, nodes: list }]
    }).sort((a, b) => b.nodes.length - a.nodes.length)
  }, [nodes, query])

  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  const total = groups.reduce((n, g) => n + g.nodes.length, 0)

  return (
    <aside className="void-panel pointer-events-auto absolute bottom-0 left-0 top-14 z-20 flex w-[268px] flex-col rounded-none border-y-0 border-l-0">
      <header className="flex items-center gap-2 px-4 pb-2 pt-3.5">
        <span className="flex-1 truncate text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
          {workspaceName || 'Case file'}
        </span>
        <button
          type="button"
          onClick={() =>
            openAddMenu({
              screen: { x: 300, y: 220 },
              world: cameraAnchor.position,
            })
          }
          className="flex items-center gap-1 text-[11px] text-accent/90 transition-colors hover:text-accent"
        >
          <Plus size={12} />
          Add
        </button>
      </header>

      <div className="px-3 pb-2">
        <div className="void-field flex items-center gap-2 px-2.5 py-1.5">
          <Search size={12} className="shrink-0 text-mist-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter the case…"
            className="w-full bg-transparent text-[12px] text-mist-100 outline-none placeholder:text-mist-500"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        {total === 0 && (
          <p className="px-4 py-6 text-center text-[12px] text-mist-500">
            {query ? 'Nothing matches.' : 'The case is empty.'}
          </p>
        )}

        {groups.map(({ type, nodes: list }) => {
          const descriptor = descriptorFor(type)
          const isOpen = !collapsed.has(type)

          return (
            <section key={type}>
              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => {
                    const next = new Set(prev)
                    if (next.has(type)) next.delete(type)
                    else next.add(type)
                    return next
                  })
                }
                className="flex w-full items-center gap-2 px-4 py-2 text-left transition-colors hover:bg-white/4"
              >
                <ChevronDown
                  size={11}
                  className={[
                    'shrink-0 text-mist-500 transition-transform duration-150',
                    isOpen ? '' : '-rotate-90',
                  ].join(' ')}
                />
                <span
                  className="h-3 w-[3px] shrink-0 rounded-full"
                  style={{ background: descriptor.color }}
                />
                <span className="flex-1 text-[12px] font-medium text-mist-300">
                  {descriptor.label}
                </span>
                <span className="text-[11px] tabular-nums text-mist-500">
                  {list.length}
                </span>
              </button>

              {isOpen &&
                list.map((node) => {
                  const active = selected.has(node.id)
                  const flag = node.flags[0]

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onMouseEnter={() => highlight(node.id)}
                      onMouseLeave={() => highlight(null)}
                      onClick={() => {
                        select(node.id)
                        flyTo(node.position, 14)
                      }}
                      className={[
                        'flex w-full items-center gap-2.5 py-[7px] pl-[30px] pr-3 text-left transition-colors',
                        active ? 'bg-white/8' : 'hover:bg-white/4',
                      ].join(' ')}
                    >
                      <span
                        className="h-[18px] w-[18px] shrink-0 rounded-[3px] border"
                        style={{
                          background: `${colorFor(node.type, node.color)}2e`,
                          borderColor: `${colorFor(node.type, node.color)}8c`,
                        }}
                      />
                      <span
                        className={[
                          'flex-1 truncate text-[12px]',
                          active ? 'text-mist-100' : 'text-mist-300',
                        ].join(' ')}
                      >
                        {node.title || 'Untitled'}
                      </span>
                      {flag && (
                        <span
                          className={[
                            'shrink-0 rounded-[3px] px-[5px] py-[1px] text-[8.5px] font-medium',
                            FLAG_STYLE[flag].className,
                          ].join(' ')}
                        >
                          {FLAG_STYLE[flag].label}
                        </span>
                      )}
                    </button>
                  )
                })}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
