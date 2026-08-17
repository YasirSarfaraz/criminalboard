import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { searchNodes } from '@/core/search'
import { descriptorFor, colorFor } from '@/core/nodeTypes'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { useSearchIndex } from '@/store/selectors'
import { TypeDot } from './primitives'

/**
 * Global search.
 *
 * Fuzzy across title, type, tag and description. Arrowing through results
 * previews each hit by highlighting it in the scene; committing one flies the
 * camera to it. Preview-on-arrow is what makes search feel spatial rather than
 * like a list that happens to sit over a 3D view.
 */
export function SearchPalette() {
  const overlay = useSessionStore((s) => s.overlay)
  const setOverlay = useSessionStore((s) => s.setOverlay)
  const select = useSessionStore((s) => s.select)
  const flyTo = useSessionStore((s) => s.flyTo)
  const highlight = useSessionStore((s) => s.highlight)

  const nodes = useGraphStore((s) => s.nodes)
  const index = useSearchIndex()

  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const open = overlay === 'search'

  const hits = useMemo(
    () => searchNodes(index, nodes, query),
    [index, nodes, query],
  )

  // Falling back to recently-updated nodes turns an empty query into a useful
  // "where was I" list rather than a blank panel.
  const recent = useMemo(
    () =>
      Object.values(nodes)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 6),
    [nodes],
  )

  const results = query.trim() ? hits.map((h) => h.node) : recent

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    // Defer so the element exists and the panel's transition has begun.
    const id = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [open])

  useEffect(() => setCursor(0), [query])

  useEffect(() => {
    if (!open) {
      highlight(null)
      return
    }
    highlight(results[cursor]?.id ?? null)
  }, [cursor, highlight, open, results])

  const commit = (id: string | undefined) => {
    const node = id ? nodes[id] : undefined
    if (!node) return

    select(node.id)
    flyTo(node.position, 10)
    setOverlay('none')
    highlight(null)
  }

  if (!open) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center pt-24">
      <div
        className="void-panel animate-rise pointer-events-auto w-[min(560px,calc(100vw-2rem))] overflow-hidden rounded-xl"
        role="dialog"
        aria-label="Search"
      >
        <div className="flex items-center gap-3 border-b border-white/6 px-4">
          <Search size={15} className="shrink-0 text-mist-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, type, tag or description"
            className="w-full bg-transparent py-3.5 text-sm text-mist-100 outline-none placeholder:text-mist-500"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setCursor((c) => Math.min(c + 1, results.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setCursor((c) => Math.max(c - 1, 0))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                commit(results[cursor]?.id)
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setOverlay('none')
              }
            }}
          />
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-mist-500">
              {query.trim() ? 'Nothing matches.' : 'No nodes yet.'}
            </p>
          ) : (
            <>
              {!query.trim() && (
                <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
                  Recent
                </p>
              )}

              {results.map((node, i) => (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => commit(node.id)}
                  className={[
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                    i === cursor ? 'bg-white/8' : 'hover:bg-white/4',
                  ].join(' ')}
                >
                  <TypeDot color={colorFor(node.type, node.color)} />

                  <span className="flex-1 truncate text-[13px] text-mist-100">
                    {node.title || 'Untitled'}
                  </span>

                  {node.tags.length > 0 && (
                    <span className="truncate text-[11px] text-mist-500">
                      {node.tags.slice(0, 2).join(' · ')}
                    </span>
                  )}

                  <span className="shrink-0 text-[10px] uppercase tracking-wide text-mist-500">
                    {descriptorFor(node.type).label}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
