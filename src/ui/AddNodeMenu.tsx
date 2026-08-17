import { useEffect, useRef } from 'react'
import * as Icons from 'lucide-react'
import { NODE_TYPES } from '@/core/types'
import { descriptorFor } from '@/core/nodeTypes'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { TypeDot } from './primitives'

/**
 * Node type picker.
 *
 * Opens at the click point when summoned from the canvas, and at screen
 * centre when summoned from the toolbar or the N key. The new node is created
 * already selected with its title focused in the inspector, so creating and
 * naming is one continuous motion.
 */
export function AddNodeMenu() {
  const addMenuAt = useSessionStore((s) => s.addMenuAt)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)
  const select = useSessionStore((s) => s.select)

  const addNode = useGraphStore((s) => s.addNode)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!addMenuAt) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openAddMenu(null)
    }
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) openAddMenu(null)
    }

    window.addEventListener('keydown', onKey)
    const id = setTimeout(() => window.addEventListener('pointerdown', onDown), 0)

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      clearTimeout(id)
    }
  }, [addMenuAt, openAddMenu])

  if (!addMenuAt) return null

  const left = Math.min(Math.max(addMenuAt.screen.x - 120, 12), window.innerWidth - 252)
  const top = Math.min(Math.max(addMenuAt.screen.y - 40, 12), window.innerHeight - 420)

  return (
    <div
      ref={ref}
      className="void-panel animate-rise pointer-events-auto absolute z-50 w-[240px] overflow-hidden rounded-xl"
      style={{ left, top }}
      role="dialog"
      aria-label="Add node"
    >
      <p className="border-b border-white/6 px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
        New node
      </p>

      <div className="max-h-[380px] overflow-y-auto p-1.5">
        {NODE_TYPES.map((type) => {
          const descriptor = descriptorFor(type)
          const Icon =
            (Icons as unknown as Record<string, Icons.LucideIcon | undefined>)[
              descriptor.icon
            ] ?? Icons.Circle

          return (
            <button
              key={type}
              type="button"
              onClick={() => {
                const id = addNode(type, addMenuAt.world, '')
                openAddMenu(null)
                select(id)
              }}
              className="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-white/6"
            >
              <Icon size={14} className="shrink-0 text-mist-500 group-hover:text-mist-300" />
              <span className="flex-1 text-[13px] text-mist-300 group-hover:text-mist-100">
                {descriptor.label}
              </span>
              <TypeDot color={descriptor.color} size={6} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
