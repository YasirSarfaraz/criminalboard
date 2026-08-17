import { useEffect, useState } from 'react'
import { useGraphStore } from '@/store/useGraphStore'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'
import { Kbd } from './primitives'

/**
 * First-run hint.
 *
 * A single line at the bottom of the screen that fades itself out once the
 * user does anything at all. Not a tour, not a modal, not a checklist —
 * the seed graph already teaches the product, this only names the first move.
 */
export function Onboarding() {
  const show = useSessionStore((s) => s.showOnboarding)
  const dismiss = useSessionStore((s) => s.dismissOnboarding)

  const selectedIds = useSessionStore((s) => s.selectedIds)
  const nodes = useGraphStore((s) => s.nodes)
  const [visible, setVisible] = useState(false)

  // Hold it back a beat so it arrives after the scene has settled.
  useEffect(() => {
    if (!show) return
    const id = setTimeout(() => setVisible(true), 900)
    return () => clearTimeout(id)
  }, [show])

  // Any real interaction retires the hint for good.
  useEffect(() => {
    if (!show) return
    if (selectedIds.length > 0) {
      setVisible(false)
      const id = setTimeout(dismiss, 400)
      return () => clearTimeout(id)
    }
  }, [dismiss, selectedIds, show])

  if (!show || Object.keys(nodes).length === 0) return null

  return (
    <div
      className={[
        'pointer-events-none absolute bottom-24 left-[268px] right-[360px] z-10 flex justify-center',
        'transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
      ].join(' ')}
    >
      {/* On its own surface — the board now reaches the bottom of the screen,
          and bare text over a card is unreadable for both of them. */}
      <p className="void-panel flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full px-4 py-1.5 text-[12px] text-mist-400">
        <span>Drag to orbit</span>
        <span className="text-mist-500/40">·</span>
        <span>Click a node to inspect</span>
        <span className="text-mist-500/40">·</span>
        <span className="flex items-center gap-1.5">
          <Kbd>Shift</Kbd> drag a node to connect it
        </span>
        <span className="text-mist-500/40">·</span>
        <span className="flex items-center gap-1.5">
          <Kbd>?</Kbd> for everything else
        </span>
      </p>
    </div>
  )
}

/** Shown when a workspace has no nodes at all. */
export function EmptyState() {
  const nodes = useGraphStore((s) => s.nodes)
  const status = useGraphStore((s) => s.status)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)

  if (status !== 'ready' || Object.keys(nodes).length > 0) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <div className="animate-fade flex flex-col items-center gap-4 text-center">
        <p className="text-[13px] text-mist-500">Nothing here yet.</p>

        <button
          type="button"
          onClick={() =>
            openAddMenu({
              screen: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
              world: cameraAnchor.position,
            })
          }
          className="pointer-events-auto rounded-lg border border-white/10 bg-white/5 px-3.5 py-1.5 text-[12.5px] text-mist-300 transition-all duration-200 hover:border-accent/30 hover:bg-white/8 hover:text-mist-100"
        >
          Create your first node
        </button>
      </div>
    </div>
  )
}
