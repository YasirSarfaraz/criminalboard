import { ArrowRight, Trash2, X } from 'lucide-react'
import { RELATIONSHIP_TYPES } from '@/core/types'
import type { ConnectionStrength } from '@/core/types'
import { relationshipFor, connectionLabel } from '@/core/relationships'
import { colorFor } from '@/core/nodeTypes'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { Field, IconButton, TextInput, TypeDot } from './primitives'

const STRENGTHS: Array<{ value: ConnectionStrength; label: string; hint: string }> = [
  { value: 'weak', label: 'Weak', hint: 'Unverified — drawn dashed' },
  { value: 'normal', label: 'Normal', hint: 'Established' },
  { value: 'strong', label: 'Strong', hint: 'Evidenced — drawn thick' },
]

/**
 * The panel for a selected connection.
 *
 * The relationship is a first-class object here, not a decoration on two
 * nodes. On a real board the string *is* the finding — what links these two,
 * and how sure you are — so it gets the same treatment a card does: rename it,
 * reclassify it, change its confidence, or cut it.
 */
export function ConnectionInspector() {
  const id = useSessionStore((s) => s.selectedConnectionId)
  const selectConnection = useSessionStore((s) => s.selectConnection)
  const select = useSessionStore((s) => s.select)

  const connections = useGraphStore((s) => s.connections)
  const nodes = useGraphStore((s) => s.nodes)
  const updateConnection = useGraphStore((s) => s.updateConnection)
  const deleteConnection = useGraphStore((s) => s.deleteConnection)

  const connection = id ? connections[id] : undefined
  const source = connection ? nodes[connection.sourceNodeId] : undefined
  const target = connection ? nodes[connection.targetNodeId] : undefined

  if (!connection || !source || !target) return null

  return (
    <div className="absolute inset-0 flex flex-col bg-void-900">
      {(
        <>
          <div className="flex items-center gap-2 border-b border-white/6 px-4 py-3">
            <TypeDot color={relationshipFor(connection.relationshipType).color} />
            <span className="flex-1 text-[11px] font-medium uppercase tracking-[0.14em] text-mist-500">
              Connection
            </span>
            <IconButton
              label="Delete connection"
              className="h-7 w-7 hover:text-rose-300"
              onClick={() => {
                deleteConnection(connection.id)
                selectConnection(null)
              }}
            >
              <Trash2 size={14} />
            </IconButton>
            <IconButton
              label="Close"
              className="h-7 w-7"
              onClick={() => selectConnection(null)}
            >
              <X size={14} />
            </IconButton>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="flex items-center gap-2 rounded-lg bg-white/4 p-2.5">
              <button
                type="button"
                onClick={() => select(source.id)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              >
                <TypeDot color={colorFor(source.type, source.color)} size={6} />
                <span className="truncate text-[12px] text-mist-200 hover:text-mist-100">
                  {source.title || 'Untitled'}
                </span>
              </button>

              <ArrowRight size={12} className="shrink-0 text-mist-500" />

              <button
                type="button"
                onClick={() => select(target.id)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              >
                <TypeDot color={colorFor(target.type, target.color)} size={6} />
                <span className="truncate text-[12px] text-mist-200 hover:text-mist-100">
                  {target.title || 'Untitled'}
                </span>
              </button>
            </div>

            <Field label="Label on the string">
              <TextInput
                value={connection.label ?? ''}
                placeholder={connectionLabel(connection.relationshipType)}
                onChange={(e) =>
                  updateConnection(connection.id, {
                    label: e.target.value || undefined,
                  })
                }
              />
            </Field>

            <Field label="Relationship">
              <div className="flex flex-wrap gap-1">
                {RELATIONSHIP_TYPES.map((type) => {
                  const descriptor = relationshipFor(type)
                  const active = connection.relationshipType === type

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        updateConnection(connection.id, {
                          relationshipType: type,
                        })
                      }
                      className={[
                        'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition-all duration-150',
                        active
                          ? 'bg-white/10 text-mist-100'
                          : 'text-mist-500 hover:bg-white/5 hover:text-mist-300',
                      ].join(' ')}
                    >
                      <TypeDot color={descriptor.color} size={6} />
                      {descriptor.label}
                    </button>
                  )
                })}
              </div>
            </Field>

            <Field label="Confidence">
              <div className="space-y-1">
                {STRENGTHS.map((option) => {
                  const active = connection.strength === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        updateConnection(connection.id, {
                          strength: option.value,
                        })
                      }
                      className={[
                        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors',
                        active ? 'bg-white/10' : 'hover:bg-white/5',
                      ].join(' ')}
                    >
                      <span className="w-6 shrink-0 text-[10px] tracking-widest text-mist-500">
                        {option.value === 'weak'
                          ? '○○'
                          : option.value === 'normal'
                            ? '●○'
                            : '●●'}
                      </span>
                      <span
                        className={[
                          'text-[12.5px]',
                          active ? 'text-mist-100' : 'text-mist-300',
                        ].join(' ')}
                      >
                        {option.label}
                      </span>
                      <span className="ml-auto text-[10.5px] text-mist-500">
                        {option.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Field>
          </div>
        </>
      )}
    </div>
  )
}
