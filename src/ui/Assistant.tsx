import { useEffect, useRef, useState } from 'react'
import { Sparkles, ArrowUp } from 'lucide-react'
import { createId } from '@/core/id'
import { relationshipFor } from '@/core/relationships'
import { descriptorFor } from '@/core/nodeTypes'
import type { NodeType, RelationshipType } from '@/core/types'
import { localExtractor, openQuestions } from '@/ai/localExtractor'
import { boundsOf, frameDistance } from '@/core/graph'
import { boardAspect } from '@/ui/boardAspect'
import { useGraphStore, type ProposalDraft } from '@/store/useGraphStore'
import { useSessionStore, type ProposedItem } from '@/store/useSessionStore'

/**
 * The case assistant.
 *
 * You describe what happened; it drafts the board. The one rule the whole
 * feature is built around: **it proposes, it never writes.** Everything it
 * produces lands in a reviewable block, itemised and individually checkable,
 * and only reaches the case when a person accepts it.
 *
 * That is not caution for its own sake. A tool that quietly inserts inferred
 * links into an investigation manufactures evidence, and a board where you
 * cannot tell a detective's finding from a machine's guess is worse than no
 * board. So accepted items are attributed to the assistant in the audit trail
 * and start at unverified confidence until a human sources them.
 */

const MODES = [
  { id: 'describe', label: 'Describe the case' },
  { id: 'paste', label: 'Paste a document' },
  { id: 'gaps', label: 'Find gaps' },
  { id: 'summary', label: 'Summarise' },
] as const

export function Assistant() {
  const thread = useSessionStore((s) => s.thread)
  const thinking = useSessionStore((s) => s.thinking)
  const pushMessage = useSessionStore((s) => s.pushMessage)
  const setThinking = useSessionStore((s) => s.setThinking)
  const toggleProposed = useSessionStore((s) => s.toggleProposed)
  const resolveMessage = useSessionStore((s) => s.resolveMessage)

  const applyProposal = useGraphStore((s) => s.applyProposal)
  const tidyLayout = useGraphStore((s) => s.tidyLayout)
  const flyTo = useSessionStore((s) => s.flyTo)
  const nodes = useGraphStore((s) => s.nodes)
  const connections = useGraphStore((s) => s.connections)

  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [thread, thinking])

  async function send(text: string) {
    const clean = text.trim()
    if (!clean || thinking) return

    setDraft('')
    pushMessage({ id: createId('m'), role: 'you', text: clean })
    setThinking(true)

    // A beat, so the exchange reads as a conversation rather than a form post.
    await new Promise((r) => setTimeout(r, 420))

    const result = await localExtractor.extract(clean)
    const questions = openQuestions(clean)

    const items: ProposedItem[] = []

    for (const entity of result.entities) {
      items.push({
        key: 'n:' + entity.title,
        kind: 'node',
        label: entity.title,
        meta: descriptorFor(entity.type).label,
        accepted: true,
        payload: entity,
      })
    }

    // Only propose links between things we are also proposing or already hold.
    const known = new Set([
      ...result.entities.map((e) => e.title.toLowerCase()),
      ...Object.values(nodes).map((n) => n.title.toLowerCase()),
    ])

    const seen = new Set<string>()
    for (const link of result.relationships) {
      const a = link.sourceTitle.toLowerCase()
      const b = link.targetTitle.toLowerCase()
      if (!known.has(a) || !known.has(b)) continue
      const key = 'l:' + [a, b].sort().join('|') + ':' + link.relationshipType
      if (seen.has(key)) continue
      seen.add(key)

      items.push({
        key,
        kind: 'link',
        label: `${link.sourceTitle}  ${link.label ?? relationshipFor(link.relationshipType).label}  ${link.targetTitle}`,
        meta: 'unverified',
        accepted: true,
        payload: link,
      })
    }

    for (const q of questions) {
      items.push({
        key: 'q:' + q,
        kind: 'question',
        label: q,
        meta: 'question',
        accepted: true,
        payload: { title: q, type: 'question' as NodeType },
      })
    }

    const nodeCount = items.filter((i) => i.kind === 'node').length
    const linkCount = items.filter((i) => i.kind === 'link').length
    const qCount = items.filter((i) => i.kind === 'question').length

    const reply =
      items.length === 0
        ? "I couldn't pull any entities out of that. Try naming the people, companies, places and dates explicitly — I work from proper nouns."
        : `Drafted ${nodeCount} ${nodeCount === 1 ? 'entity' : 'entities'} and ${linkCount} ${linkCount === 1 ? 'link' : 'links'}.` +
          (qCount > 0
            ? ` ${qCount} thing${qCount === 1 ? '' : 's'} I couldn't determine — raised as open questions rather than guessing.`
            : '')

    pushMessage({
      id: createId('m'),
      role: 'assistant',
      text: reply,
      items: items.length > 0 ? items : undefined,
    })
    setThinking(false)
  }

  function accept(messageId: string, items: ProposedItem[]) {
    const chosen = items.filter((i) => i.accepted)
    const proposal: ProposalDraft = { entities: [], links: [] }

    for (const item of chosen) {
      if (item.kind === 'node') {
        const e = item.payload as {
          title: string; type: NodeType; description?: string; tags?: string[]
        }
        proposal.entities.push(e)
      } else if (item.kind === 'question') {
        const q = item.payload as { title: string; type: NodeType }
        proposal.entities.push({ ...q, tags: ['open'] })
      } else {
        const l = item.payload as {
          sourceTitle: string; targetTitle: string
          relationshipType: RelationshipType; label?: string
        }
        proposal.links.push(l)
      }
    }

    applyProposal(proposal)
    tidyLayout()
    resolveMessage(messageId)

    // Re-frame, or the tidied board rearranges itself outside the viewport and
    // it looks as though nothing happened.
    window.setTimeout(() => {
      const list = Object.values(useGraphStore.getState().nodes)
      const bounds = boundsOf(list)
      flyTo(
        bounds.center,
        frameDistance(list, 50, boardAspect()),
      )
    }, 80)
  }

  const empty = thread.length === 0

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
        {empty && (
          <div className="rounded-lg border border-accent/25 bg-accent/[0.07] px-3 py-2.5">
            <p className="text-[12px] font-medium text-mist-100">
              Describe the case in your own words
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-mist-400">
              I'll draft entities and links onto the board. Nothing is added
              until you accept it, and everything I add is marked unverified.
            </p>
            <p className="mt-2 text-[10.5px] leading-relaxed text-mist-500">
              Runs entirely on this machine — no case data leaves your computer.
            </p>
          </div>
        )}

        {thread.map((m) =>
          m.role === 'you' ? (
            <div
              key={m.id}
              className="rounded-lg bg-void-700/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-mist-100"
            >
              {m.text}
            </div>
          ) : (
            <div key={m.id} className="space-y-2.5">
              <p className="text-[11.5px] leading-relaxed text-mist-300">
                {m.text}
              </p>

              {m.items && !m.resolved && (
                <ProposalBlock
                  items={m.items}
                  onToggle={(key) => toggleProposed(m.id, key)}
                  onAccept={() => accept(m.id, m.items ?? [])}
                  onDiscard={() => resolveMessage(m.id)}
                />
              )}

              {m.items && m.resolved && (
                <p className="rounded-md border border-white/8 bg-white/4 px-2.5 py-1.5 text-[10.5px] text-mist-500">
                  Added to the board · attributed to Assistant · unverified
                </p>
              )}
            </div>
          ),
        )}

        {thinking && (
          <p className="flex items-center gap-2 text-[11.5px] text-mist-500">
            <Sparkles size={12} className="animate-pulse text-accent" />
            Reading…
          </p>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="shrink-0 space-y-2.5 border-t border-white/6 px-3.5 py-3">
        <div className="flex flex-wrap gap-1.5">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                if (mode.id === 'gaps') void send(describeGaps(nodes, connections))
                else if (mode.id === 'summary') void send(describeCase(nodes))
                else setDraft(mode.id === 'paste' ? '' : draft)
              }}
              className="rounded-full border border-white/8 bg-void-700/60 px-2.5 py-1 text-[9.5px] text-mist-400 transition-colors hover:border-accent/30 hover:text-mist-100"
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="void-field flex items-end gap-2 px-3 py-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send(draft)
              }
            }}
            rows={2}
            placeholder="Tell me what happened…"
            className="max-h-40 w-full resize-none bg-transparent text-[11.5px] leading-relaxed text-mist-100 outline-none placeholder:text-mist-500"
          />
          <button
            type="button"
            onClick={() => void send(draft)}
            disabled={!draft.trim() || thinking}
            className="mb-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent/20 text-accent transition-opacity disabled:opacity-30"
          >
            <ArrowUp size={12} />
          </button>
        </div>
      </div>
    </div>
  )
}

function ProposalBlock({
  items,
  onToggle,
  onAccept,
  onDiscard,
}: {
  items: ProposedItem[]
  onToggle: (key: string) => void
  onAccept: () => void
  onDiscard: () => void
}) {
  const chosen = items.filter((i) => i.accepted).length

  return (
    <div className="overflow-hidden rounded-lg border border-dashed border-accent/35 bg-void-950/50">
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="flex-1 text-[8.5px] font-medium uppercase tracking-[0.1em] text-accent">
          Proposed — not yet on the board
        </span>
        <span className="text-[10px] tabular-nums text-mist-500">
          {items.length}
        </span>
      </div>

      <div className="max-h-[280px] overflow-y-auto">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onToggle(item.key)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left transition-colors hover:bg-white/4"
          >
            <span
              className={[
                'grid h-3 w-3 shrink-0 place-items-center rounded-[3px] border text-[8px]',
                item.accepted
                  ? 'border-accent bg-accent text-void-950'
                  : 'border-white/20 text-transparent',
              ].join(' ')}
            >
              ✓
            </span>
            <span
              className={[
                'shrink-0 text-[10px]',
                item.kind === 'question'
                  ? 'text-rose-300/80'
                  : item.kind === 'link'
                    ? 'text-teal-300/80'
                    : 'text-accent/80',
              ].join(' ')}
            >
              {item.kind === 'node' ? '+' : item.kind === 'link' ? '→' : '?'}
            </span>
            <span className="flex-1 truncate text-[11px] text-mist-100">
              {item.label}
            </span>
            <span className="shrink-0 text-[9.5px] text-mist-500">
              {item.meta}
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 px-3 py-2.5">
        <button
          type="button"
          onClick={onAccept}
          disabled={chosen === 0}
          className="rounded-md bg-accent px-3 py-1.5 text-[11px] font-medium text-void-950 transition-opacity disabled:opacity-40"
        >
          Add {chosen}
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-md border border-white/10 px-2.5 py-1.5 text-[11px] text-mist-500 transition-colors hover:text-mist-300"
        >
          Discard
        </button>
      </div>
    </div>
  )
}

/** Turns the current board into a prompt about what is missing from it. */
function describeGaps(
  nodes: Record<string, { id: string; title: string; type: string }>,
  connections: Record<string, { sourceNodeId: string; targetNodeId: string }>,
): string {
  const degree = new Map<string, number>()
  for (const c of Object.values(connections)) {
    degree.set(c.sourceNodeId, (degree.get(c.sourceNodeId) ?? 0) + 1)
    degree.set(c.targetNodeId, (degree.get(c.targetNodeId) ?? 0) + 1)
  }
  const orphans = Object.values(nodes)
    .filter((n) => (degree.get(n.id) ?? 0) === 0)
    .map((n) => n.title)

  return orphans.length > 0
    ? `These are on the board but connected to nothing: ${orphans.join(', ')}.`
    : 'Everything on the board is connected to something.'
}

function describeCase(
  nodes: Record<string, { title: string; type: string }>,
): string {
  const people = Object.values(nodes).filter((n) => n.type === 'person')
  return `The case currently holds ${Object.keys(nodes).length} entities, including ${people.length} people: ${people.map((p) => p.title).join(', ')}.`
}
