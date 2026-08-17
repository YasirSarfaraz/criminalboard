import {
  Crosshair,
  Keyboard,
  LayoutGrid,
  Maximize2,
  Plus,
  Redo2,
  Undo2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { boundsOf, frameDistance } from '@/core/graph'
import { boardAspect } from './boardAspect'
import { redo, undo, useGraphStore } from '@/store/useGraphStore'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'
import { IconButton } from './primitives'

/**
 * Bottom toolbar.
 *
 * Six affordances, centred, floating. Everything here is also a keyboard
 * shortcut — the toolbar exists so the shortcuts are discoverable, not because
 * the mouse is the intended path.
 */
export function Toolbar() {
  const nodes = useGraphStore((s) => s.nodes)
  const tidyLayout = useGraphStore((s) => s.tidyLayout)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)
  const setOverlay = useSessionStore((s) => s.setOverlay)
  const overlay = useSessionStore((s) => s.overlay)
  const flyTo = useSessionStore((s) => s.flyTo)
  const setFocused = useSessionStore((s) => s.setFocused)
  const focusedId = useSessionStore((s) => s.focusedId)
  const selectedIds = useSessionStore((s) => s.selectedIds)

  const [history, setHistory] = useState({ past: 0, future: 0 })

  // zundo's temporal store is separate, so subscribe to it directly.
  useEffect(() => {
    const temporal = useGraphStore.temporal
    const sync = () => {
      const state = temporal.getState()
      setHistory({
        past: state.pastStates.length,
        future: state.futureStates.length,
      })
    }
    sync()
    return temporal.subscribe(sync)
  }, [])

  const frameAll = () => {
    const list = Object.values(useGraphStore.getState().nodes)
    const bounds = boundsOf(list)
    // Same fit used on first load, so "frame all" and opening the board agree.
    flyTo(bounds.center, frameDistance(list, 50, boardAspect()))
    setFocused(null)
  }

  const focusSelected = () => {
    const id = selectedIds[0]
    const node = id ? nodes[id] : undefined
    if (!node) return

    if (focusedId === node.id) {
      setFocused(null)
      return
    }

    setFocused(node.id)
    flyTo(node.position, 9)
  }

  return (
    <div className="pointer-events-none absolute bottom-0 left-[268px] right-[360px] z-20 flex justify-center p-4">
      <div className="void-panel pointer-events-auto flex items-center gap-0.5 rounded-xl p-1.5">
        <IconButton
          label="Add node (N)"
          onClick={() =>
            openAddMenu({
              screen: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
              world: cameraAnchor.position,
            })
          }
        >
          <Plus size={17} />
        </IconButton>

        <div className="mx-1 h-5 w-px bg-white/8" />

        <IconButton
          label="Undo (Cmd Z)"
          disabled={history.past === 0}
          className={history.past === 0 ? 'opacity-30' : ''}
          onClick={() => undo()}
        >
          <Undo2 size={16} />
        </IconButton>

        <IconButton
          label="Redo (Cmd Shift Z)"
          disabled={history.future === 0}
          className={history.future === 0 ? 'opacity-30' : ''}
          onClick={() => redo()}
        >
          <Redo2 size={16} />
        </IconButton>

        <div className="mx-1 h-5 w-px bg-white/8" />

        <IconButton
          label="Focus selected (F)"
          active={Boolean(focusedId)}
          disabled={selectedIds.length === 0}
          className={selectedIds.length === 0 ? 'opacity-30' : ''}
          onClick={focusSelected}
        >
          <Crosshair size={16} />
        </IconButton>

        <IconButton
          label="Tidy the board — pull connected cards together"
          onClick={() => {
            tidyLayout()
            // Re-frame afterwards, or the board rearranges itself off-screen.
            window.setTimeout(frameAll, 60)
          }}
        >
          <LayoutGrid size={16} />
        </IconButton>

        <IconButton label="Frame all (Space)" onClick={frameAll}>
          <Maximize2 size={16} />
        </IconButton>

        <IconButton
          label="Shortcuts (?)"
          active={overlay === 'shortcuts'}
          onClick={() =>
            setOverlay(overlay === 'shortcuts' ? 'none' : 'shortcuts')
          }
        >
          <Keyboard size={16} />
        </IconButton>
      </div>
    </div>
  )
}
