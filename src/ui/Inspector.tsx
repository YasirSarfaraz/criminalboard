import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, Copy, Crosshair, ExternalLink, Link2, Plus, Trash2, X,
} from 'lucide-react'
import { NODE_TYPES } from '@/core/types'
import type { ConnectionStrength, NodeType, SourcedFact } from '@/core/types'
import { descriptorFor, colorFor } from '@/core/nodeTypes'
import { connectionLabel } from '@/core/relationships'
import { connectionsFor } from '@/core/graph'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { useSelectedNode } from '@/store/selectors'
import { createFact } from '@/data/factory'
import { imageForNode } from '@/data/imagery'
import { Field, IconButton, TextArea, TextInput, TypeDot } from './primitives'

/**
 * The entity panel.
 *
 * Organised around **sourced facts** rather than form fields, because that is
 * what a case file is: a set of claims, each with a citation and a confidence,
 * each attributable to whoever entered it. A description box alone lets you
 * write "he was there" with nothing behind it; this makes you say how you know.
 */

const CONFIDENCE: Array<{ value: ConnectionStrength; glyph: string; label: string }> = [
  { value: 'weak', glyph: '○○○', label: 'Unverified' },
  { value: 'normal', glyph: '●●○', label: 'Established' },
  { value: 'strong', glyph: '●●●', label: 'Evidenced' },
]

const glyphFor = (c: ConnectionStrength) =>
  CONFIDENCE.find((x) => x.value === c)?.glyph ?? '○○○'

const colourFor = (c: ConnectionStrength) =>
  c === 'strong' ? 'text-teal-300' : c === 'normal' ? 'text-amber-300' : 'text-mist-500'

export function Inspector() {
  const node = useSelectedNode()
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const selectedConnectionId = useSessionStore((s) => s.selectedConnectionId)
  const clearSelection = useSessionStore((s) => s.clearSelection)
  const setFocused = useSessionStore((s) => s.setFocused)
  const flyTo = useSessionStore((s) => s.flyTo)
  const select = useSessionStore((s) => s.select)
  const beginConnect = useSessionStore((s) => s.beginConnect)

  const updateNode = useGraphStore((s) => s.updateNode)
  const deleteNodes = useGraphStore((s) => s.deleteNodes)
  const duplicateNodes = useGraphStore((s) => s.duplicateNodes)
  const connections = useGraphStore((s) => s.connections)
  const nodes = useGraphStore((s) => s.nodes)

  const [tagDraft, setTagDraft] = useState('')
  const [newFact, setNewFact] = useState('')
  const [newSource, setNewSource] = useState('')
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    setTagDraft(node?.tags.join(', ') ?? '')
    setEditing(false)
  }, [node?.id, node?.tags])

  const related = useMemo(
    () => (node ? connectionsFor(node.id, connections) : []),
    [connections, node],
  )

  if (selectedConnectionId) return null

  if (!node || selectedIds.length !== 1) {
    return (
      <div className="grid h-full place-items-center px-8 text-center">
        <p className="text-[12px] leading-relaxed text-mist-500">
          {selectedIds.length > 1
            ? `${selectedIds.length} selected. Pick one to inspect it, or select exactly two to trace the path between them.`
            : 'Select a card to see what it is, where the information came from, and who put it there.'}
        </p>
      </div>
    )
  }

  const addFact = () => {
    const text = newFact.trim()
    if (!text) return
    const sources = newSource
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    updateNode(node.id, {
      facts: [...node.facts, createFact(text, sources, sources.length ? 'normal' : 'weak')],
    })
    setNewFact('')
    setNewSource('')
  }

  const cycleFact = (fact: SourcedFact) => {
    const order: ConnectionStrength[] = ['weak', 'normal', 'strong']
    const next = order[(order.indexOf(fact.confidence) + 1) % 3] ?? 'weak'
    updateNode(node.id, {
      facts: node.facts.map((f) => (f.id === fact.id ? { ...f, confidence: next } : f)),
    })
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-1.5 border-b border-white/6 px-4 py-3">
        <TypeDot color={colorFor(node.type, node.color)} />
        <span className="flex-1 text-[10px] font-medium uppercase tracking-[0.14em] text-mist-500">
          {descriptorFor(node.type).label}
        </span>
        <IconButton label="Connect to… (C)" className="h-7 w-7" onClick={() => beginConnect(node.id)}>
          <Link2 size={13} />
        </IconButton>
        <IconButton
          label="Focus (F)"
          className="h-7 w-7"
          onClick={() => { setFocused(node.id); flyTo(node.position, 14) }}
        >
          <Crosshair size={13} />
        </IconButton>
        <IconButton
          label="Duplicate"
          className="h-7 w-7"
          onClick={() => { const [c] = duplicateNodes([node.id]); if (c) select(c) }}
        >
          <Copy size={13} />
        </IconButton>
        <IconButton
          label="Delete"
          className="h-7 w-7 hover:text-rose-300"
          onClick={() => { deleteNodes([node.id]); clearSelection() }}
        >
          <Trash2 size={13} />
        </IconButton>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Identity */}
        <div className="flex items-start gap-3">
          {/*
            The same image the card shows on the board. Without it the panel
            opens on a blank swatch beside a face the user is looking straight
            at, which reads as a different record.
          */}
          <span
            className="mt-0.5 h-14 w-14 shrink-0 overflow-hidden rounded-md border"
            style={{
              background: `${colorFor(node.type, node.color)}33`,
              borderColor: `${colorFor(node.type, node.color)}8c`,
            }}
          >
            <img
              src={
                node.imageUrl ??
                // Same seed as NodeCard, or the two disagree.
                imageForNode(
                  node.type,
                  node.id + node.title,
                  colorFor(node.type, node.color),
                )
              }
              alt=""
              className="h-full w-full object-cover"
            />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <input
              value={node.title}
              placeholder="Untitled"
              onChange={(e) => updateNode(node.id, { title: e.target.value })}
              className="w-full bg-transparent text-[16px] font-semibold text-mist-100 outline-none placeholder:text-mist-500"
            />
            {node.flags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {node.flags.map((f) => (
                  <span
                    key={f}
                    className="rounded-[3px] bg-white/8 px-1.5 py-0.5 text-[8.5px] font-medium uppercase tracking-wide text-mist-300"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[11px] text-mist-500">
              Added by {node.addedBy}
              {node.date ? ` · ${node.date.slice(0, 10)}` : ''}
            </p>
            {node.url && (
              <a
                href={node.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-[11px] text-accent/85 transition-colors hover:text-accent"
              >
                <ExternalLink size={10} />
                {prettyHost(node.url)}
              </a>
            )}
          </div>
        </div>

        {/* Sourced facts — the heart of the panel */}
        <section className="space-y-2">
          <p className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-mist-500">
            Sourced facts · {node.facts.length}
          </p>

          {node.facts.map((fact) => (
            <div
              key={fact.id}
              className="group rounded-md border border-white/8 bg-void-950/50 px-2.5 py-2"
            >
              <p className="text-[12px] leading-relaxed text-mist-100">{fact.text}</p>
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  title="Click to change confidence"
                  onClick={() => cycleFact(fact)}
                  className={`shrink-0 text-[8px] tracking-wider ${colourFor(fact.confidence)}`}
                >
                  {glyphFor(fact.confidence)}
                </button>
                {/* Citations open the record. A source you cannot check is
                    only marginally better than no source at all. */}
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 text-[10px] text-mist-500">
                  {fact.sources.length === 0 && 'no source recorded'}
                  {fact.sources.map((source, i) =>
                    source.url ? (
                      <a
                        key={source.label + i}
                        href={source.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-0.5 text-accent/80 underline decoration-accent/25 underline-offset-2 transition-colors hover:text-accent"
                      >
                        {source.label}
                        <ExternalLink size={8} />
                      </a>
                    ) : (
                      <span key={source.label + i}>{source.label}</span>
                    ),
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateNode(node.id, {
                      facts: node.facts.filter((f) => f.id !== fact.id),
                    })
                  }
                  className="shrink-0 text-mist-500 opacity-0 transition-opacity hover:text-rose-300 group-hover:opacity-100"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ))}

          <div className="space-y-1.5 rounded-md border border-dashed border-white/10 p-2">
            <TextInput
              value={newFact}
              placeholder="What do we know?"
              onChange={(e) => setNewFact(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addFact() }}
              className="!border-transparent !bg-transparent !px-1 text-[12px]"
            />
            <div className="flex items-center gap-1.5">
              <TextInput
                value={newSource}
                placeholder="Source — exhibit, witness, system"
                onChange={(e) => setNewSource(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addFact() }}
                className="!border-transparent !bg-transparent !px-1 text-[10.5px]"
              />
              <button
                type="button"
                onClick={addFact}
                disabled={!newFact.trim()}
                className="grid h-6 w-6 shrink-0 place-items-center rounded bg-white/8 text-mist-300 transition-opacity disabled:opacity-30"
              >
                <Plus size={12} />
              </button>
            </div>
          </div>
        </section>

        {/* Linked */}
        {related.length > 0 && (
          <section className="space-y-1.5">
            <p className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-mist-500">
              Linked · {related.length}
            </p>
            {related.map((connection) => {
              const otherId =
                connection.sourceNodeId === node.id
                  ? connection.targetNodeId
                  : connection.sourceNodeId
              const other = nodes[otherId]
              if (!other) return null
              const outgoing = connection.sourceNodeId === node.id

              return (
                <div key={connection.id} className="flex items-center gap-2">
                  <span className={`shrink-0 text-[8px] ${colourFor(connection.strength)}`}>
                    {glyphFor(connection.strength)}
                  </span>
                  <span className="w-[70px] shrink-0 truncate text-[10px] text-mist-500">
                    {connectionLabel(connection.relationshipType, connection.label)}
                  </span>
                  <ArrowRight
                    size={10}
                    className={`shrink-0 text-mist-500 ${outgoing ? '' : 'rotate-180'}`}
                  />
                  <button
                    type="button"
                    onClick={() => select(other.id)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                  >
                    <TypeDot color={colorFor(other.type, other.color)} size={5} />
                    <span className="truncate text-[11.5px] text-mist-300 hover:text-mist-100">
                      {other.title}
                    </span>
                  </button>
                </div>
              )
            })}
          </section>
        )}

        {/* Audit trail */}
        <section className="space-y-1">
          <p className="text-[9.5px] font-medium uppercase tracking-[0.1em] text-mist-500">
            Audit trail
          </p>
          {node.audit.map((entry) => (
            <p key={entry.id} className="text-[10px] leading-relaxed text-mist-500">
              {entry.text} · {entry.actor} · {new Date(entry.at).toLocaleDateString()}
            </p>
          ))}
        </section>

        {/* Everything else, tucked away */}
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="text-[10.5px] text-mist-500 transition-colors hover:text-mist-300"
        >
          {editing ? 'Hide' : 'Edit'} type, tags and notes
        </button>

        {editing && (
          <div className="space-y-3 border-t border-white/6 pt-3">
            <Field label="Type">
              <div className="flex flex-wrap gap-1">
                {NODE_TYPES.map((type) => (
                  <TypeChip
                    key={type}
                    type={type}
                    active={node.type === type}
                    onClick={() => updateNode(node.id, { type })}
                  />
                ))}
              </div>
            </Field>

            <Field label="Summary shown on the card">
              <TextArea
                rows={3}
                value={node.description}
                placeholder="One line, readable from across the room"
                onChange={(e) => updateNode(node.id, { description: e.target.value })}
              />
            </Field>

            <Field label="Tags">
              <TextInput
                value={tagDraft}
                placeholder="comma, separated"
                onChange={(e) => setTagDraft(e.target.value)}
                onBlur={() =>
                  updateNode(node.id, {
                    tags: tagDraft.split(',').map((t) => t.trim()).filter(Boolean),
                  })
                }
              />
            </Field>

            <div className="grid grid-cols-2 gap-2">
              <Field label="Date">
                <TextInput
                  type="date"
                  value={node.date?.slice(0, 10) ?? ''}
                  onChange={(e) => updateNode(node.id, { date: e.target.value || undefined })}
                />
              </Field>
              <Field label="Size">
                <input
                  type="range"
                  min={0.6} max={1.8} step={0.05}
                  value={node.scale}
                  onChange={(e) => updateNode(node.id, { scale: Number(e.target.value) })}
                  className="mt-2 w-full accent-[var(--color-accent)]"
                />
              </Field>
            </div>

            {/*
              Available on every card, not just image nodes. The generated
              artwork is a stand-in — paste an archival photograph and it
              replaces it.
            */}
            <Field label="Reference link">
              <TextInput
                value={node.url ?? ''}
                placeholder="https://…"
                onChange={(e) =>
                  updateNode(node.id, { url: e.target.value || undefined })
                }
              />
            </Field>

            <Field label="Photograph — paste an image URL">
              <TextInput
                value={node.imageUrl ?? ''}
                placeholder="https://…"
                onChange={(e) =>
                  updateNode(node.id, { imageUrl: e.target.value || undefined })
                }
              />
            </Field>

            <Field label="Notes">
              <TextArea
                rows={3}
                value={node.notes}
                placeholder="Working thoughts — not shown on the board"
                onChange={(e) => updateNode(node.id, { notes: e.target.value })}
              />
            </Field>
          </div>
        )}
      </div>
    </div>
  )
}

/** "en.wikipedia.org/wiki/Richard_Nixon" → "en.wikipedia.org · Richard Nixon" */
function prettyHost(url: string): string {
  try {
    const parsed = new URL(url)
    const last = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() ?? '')
    const host = parsed.hostname.replace(/^www\./, '')
    return last ? `${host} · ${last.replace(/_/g, ' ')}` : host
  } catch {
    return url
  }
}

function TypeChip({
  type, active, onClick,
}: { type: NodeType; active: boolean; onClick: () => void }) {
  const descriptor = descriptorFor(type)
  return (
    <button
      type="button"
      onClick={onClick}
      title={descriptor.hint}
      className={[
        'flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] transition-all duration-150',
        active ? 'bg-white/10 text-mist-100' : 'text-mist-500 hover:bg-white/5 hover:text-mist-300',
      ].join(' ')}
    >
      <TypeDot color={descriptor.color} size={6} />
      {descriptor.label}
    </button>
  )
}
