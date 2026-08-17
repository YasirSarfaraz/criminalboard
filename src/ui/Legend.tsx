import { useMemo, useState } from 'react'
import { ChevronDown, KeyRound } from 'lucide-react'
import { RELATIONSHIP_DESCRIPTORS } from '@/core/relationships'
import type { RelationshipType } from '@/core/types'
import { useGraphStore } from '@/store/useGraphStore'

/**
 * The key to the wall.
 *
 * Colour-coding without a key is decoration. An analyst opening someone else's
 * case cannot be expected to infer that dashed means unverified or that the red
 * string is the contradiction — so the board states it outright.
 *
 * Only relationships actually used in this workspace are listed, so the key
 * stays as short as the case is and never becomes a wall of unused vocabulary.
 */
export function Legend() {
  const connections = useGraphStore((s) => s.connections)
  const [open, setOpen] = useState(true)

  const used = useMemo(() => {
    const counts = new Map<RelationshipType, number>()
    for (const connection of Object.values(connections)) {
      counts.set(
        connection.relationshipType,
        (counts.get(connection.relationshipType) ?? 0) + 1,
      )
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [connections])

  if (used.length === 0) return null

  return (
    // Sits clear of the right panel rather than under it.
    <div className="pointer-events-auto absolute right-[376px] top-20 z-10 w-[210px]">
      <div className="void-panel overflow-hidden rounded-xl">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-white/4"
        >
          <KeyRound size={12} className="text-mist-500" />
          <span className="flex-1 text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
            Key
          </span>
          <ChevronDown
            size={13}
            className={[
              'text-mist-500 transition-transform duration-200',
              open ? '' : '-rotate-90',
            ].join(' ')}
          />
        </button>

        {open && (
          <div className="space-y-3 border-t border-white/6 px-3 py-2.5">
            {/* How certain the link is — the distinction that matters most. */}
            <section className="space-y-1.5">
              <p className="text-[9.5px] uppercase tracking-[0.1em] text-mist-500">
                Confidence
              </p>

              <Row label="Evidenced">
                <span className="block h-[3.5px] w-9 rounded-full bg-mist-100/80" />
              </Row>
              <Row label="Established">
                <span className="block h-[2px] w-9 rounded-full bg-mist-100/70" />
              </Row>
              <Row label="Unverified">
                <span
                  className="block h-[2px] w-9"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg,rgba(229,231,235,0.75) 0 4px,transparent 4px 8px)',
                  }}
                />
              </Row>
              <Row label="Direction">
                <span className="flex w-9 items-center gap-0.5">
                  <span className="block h-[2px] flex-1 bg-mist-100/60" />
                  <span className="text-[9px] leading-none text-mist-100/80">▶</span>
                </span>
              </Row>
            </section>

            {/* What the link means. */}
            <section className="space-y-1">
              <p className="text-[9.5px] uppercase tracking-[0.1em] text-mist-500">
                Relationship
              </p>

              {used.map(([type, count]) => {
                const descriptor = RELATIONSHIP_DESCRIPTORS[type]
                return (
                  <div key={type} className="flex items-center gap-2">
                    <span
                      className="block h-[2.5px] w-9 shrink-0 rounded-full"
                      style={{
                        background: descriptor.dashed
                          ? undefined
                          : descriptor.color,
                        backgroundImage: descriptor.dashed
                          ? `repeating-linear-gradient(90deg, ${descriptor.color} 0 4px, transparent 4px 8px)`
                          : undefined,
                      }}
                    />
                    <span className="flex-1 truncate text-[11px] text-mist-300">
                      {descriptor.label}
                    </span>
                    <span className="text-[10px] tabular-nums text-mist-500">
                      {count}
                    </span>
                  </div>
                )
              })}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex w-9 shrink-0 justify-center">{children}</span>
      <span className="text-[11px] text-mist-300">{label}</span>
    </div>
  )
}
