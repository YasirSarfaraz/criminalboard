import { useEffect, useRef, useState } from 'react'
import { RELATIONSHIP_TYPES } from '@/core/types'
import type { ConnectionStrength, RelationshipType } from '@/core/types'
import { relationshipFor } from '@/core/relationships'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { TypeDot } from './primitives'

/**
 * Appears where the user dropped a connection.
 *
 * Anchored to the drop point rather than centred on screen, so the choice
 * happens where the attention already is. Defaults to "Related to" at normal
 * strength — pressing Enter or clicking away commits that, because forcing a
 * taxonomy decision on every link would kill the flow of building a graph fast.
 */

const STRENGTHS: Array<{ value: ConnectionStrength; label: string }> = [
  { value: 'weak', label: 'Weak' },
  { value: 'normal', label: 'Normal' },
  { value: 'strong', label: 'Strong' },
]

export function RelationshipPicker() {
  const pending = useSessionStore((s) => s.pending)
  const clearPending = useSessionStore((s) => s.clearPending)
  const connect = useGraphStore((s) => s.connect)
  const nodes = useGraphStore((s) => s.nodes)

  const [strength, setStrength] = useState<ConnectionStrength>('normal')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => setStrength('normal'), [pending?.sourceId, pending?.targetId])

  useEffect(() => {
    if (!pending) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        clearPending()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        commit('relatedTo')
      }
    }

    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) clearPending()
    }

    window.addEventListener('keydown', onKey)
    // Deferred so the pointerup that opened this does not immediately close it.
    const id = setTimeout(
      () => window.addEventListener('pointerdown', onDown),
      0,
    )

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      clearTimeout(id)
    }
    // Re-registering on every render would tear down and rebuild these
    // listeners continuously; the pending pair is the only thing they depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending?.sourceId, pending?.targetId, strength])

  if (!pending) return null

  const source = nodes[pending.sourceId]
  const target = nodes[pending.targetId]
  if (!source || !target) return null

  function commit(type: RelationshipType) {
    if (!pending) return
    connect(pending.sourceId, pending.targetId, type, strength)
    clearPending()
  }

  // Keep the panel inside the viewport when the drop lands near an edge.
  const left = Math.min(Math.max(pending.screen.x - 130, 12), window.innerWidth - 272)
  const top = Math.min(pending.screen.y + 14, window.innerHeight - 340)

  return (
    <div
      ref={ref}
      className="void-panel animate-rise pointer-events-auto absolute z-50 w-[260px] overflow-hidden rounded-xl"
      style={{ left, top }}
      role="dialog"
      aria-label="Choose relationship"
    >
      <div className="border-b border-white/6 px-3 py-2.5">
        <p className="truncate text-[11px] text-mist-500">
          <span className="text-mist-300">{source.title || 'Untitled'}</span>
          {' → '}
          <span className="text-mist-300">{target.title || 'Untitled'}</span>
        </p>
      </div>

      <div className="max-h-[220px] overflow-y-auto p-1.5">
        {RELATIONSHIP_TYPES.map((type) => {
          const descriptor = relationshipFor(type)
          return (
            <button
              key={type}
              type="button"
              onClick={() => commit(type)}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] text-mist-300 transition-colors hover:bg-white/6 hover:text-mist-100"
            >
              <TypeDot color={descriptor.color} size={7} />
              <span className="flex-1">{descriptor.label}</span>
              {descriptor.dashed && (
                <span className="text-[10px] text-mist-500">dashed</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1 border-t border-white/6 p-1.5">
        {STRENGTHS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setStrength(option.value)}
            className={[
              'flex-1 rounded-md py-1 text-[11px] transition-colors',
              strength === option.value
                ? 'bg-white/10 text-mist-100'
                : 'text-mist-500 hover:bg-white/5 hover:text-mist-300',
            ].join(' ')}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
