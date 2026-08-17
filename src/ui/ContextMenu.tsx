import { useEffect, useRef } from 'react'
import {
  Copy,
  Crosshair,
  Link2,
  Plus,
  Trash2,
  Ungroup,
  Group as GroupIcon,
} from 'lucide-react'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { MenuItem } from './primitives'

/** Right-click actions. Contents change depending on what was clicked. */
export function ContextMenu() {
  const menu = useSessionStore((s) => s.contextMenu)
  const close = useSessionStore((s) => s.closeContextMenu)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)
  const select = useSessionStore((s) => s.select)
  const selectedIds = useSessionStore((s) => s.selectedIds)
  const clearSelection = useSessionStore((s) => s.clearSelection)
  const setFocused = useSessionStore((s) => s.setFocused)
  const flyTo = useSessionStore((s) => s.flyTo)
  const beginConnect = useSessionStore((s) => s.beginConnect)

  const nodes = useGraphStore((s) => s.nodes)
  const deleteNodes = useGraphStore((s) => s.deleteNodes)
  const duplicateNodes = useGraphStore((s) => s.duplicateNodes)
  const createGroup = useGraphStore((s) => s.createGroup)
  const assignGroup = useGraphStore((s) => s.assignGroup)
  const deleteConnection = useGraphStore((s) => s.deleteConnection)
  const selectConnection = useSessionStore((s) => s.selectConnection)

  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close()
    }

    window.addEventListener('keydown', onKey)
    const id = setTimeout(() => window.addEventListener('pointerdown', onDown), 0)

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      clearTimeout(id)
    }
  }, [close, menu])

  if (!menu) return null

  const node = menu.nodeId ? nodes[menu.nodeId] : undefined
  const connectionId = menu.connectionId ?? null
  // Operate on the whole selection when the click landed inside it.
  const targets =
    menu.nodeId && selectedIds.includes(menu.nodeId) ? selectedIds : menu.nodeId ? [menu.nodeId] : []

  const left = Math.min(menu.x, window.innerWidth - 212)
  const top = Math.min(menu.y, window.innerHeight - 260)

  const grouped = targets.some((id) => nodes[id]?.groupId)

  return (
    <div
      ref={ref}
      className="void-panel animate-fade pointer-events-auto absolute z-50 w-[200px] rounded-lg p-1.5"
      style={{ left, top }}
      role="menu"
    >
      {connectionId ? (
        <>
          <MenuItem
            icon={<Link2 size={13} />}
            onClick={() => {
              selectConnection(connectionId)
              close()
            }}
          >
            Edit relationship
          </MenuItem>

          <div className="my-1 h-px bg-white/6" />

          <MenuItem
            icon={<Trash2 size={13} />}
            danger
            onClick={() => {
              deleteConnection(connectionId)
              selectConnection(null)
              close()
            }}
          >
            Cut this string
          </MenuItem>
        </>
      ) : node ? (
        <>
          <MenuItem
            icon={<Link2 size={13} />}
            shortcut="C"
            onClick={() => {
              select(node.id)
              beginConnect(node.id)
              close()
            }}
          >
            Connect to…
          </MenuItem>

          <MenuItem
            icon={<Crosshair size={13} />}
            shortcut="F"
            onClick={() => {
              select(node.id)
              setFocused(node.id)
              flyTo(node.position, 9)
              close()
            }}
          >
            Focus
          </MenuItem>

          <MenuItem
            icon={<Copy size={13} />}
            shortcut="⌘D"
            onClick={() => {
              const created = duplicateNodes(targets)
              if (created[0]) select(created[0])
              close()
            }}
          >
            Duplicate
          </MenuItem>

          {targets.length > 1 && !grouped && (
            <MenuItem
              icon={<GroupIcon size={13} />}
              onClick={() => {
                createGroup(`Group of ${targets.length}`, '#7dd3fc', targets)
                close()
              }}
            >
              Group {targets.length}
            </MenuItem>
          )}

          {grouped && (
            <MenuItem
              icon={<Ungroup size={13} />}
              onClick={() => {
                assignGroup(targets, undefined)
                close()
              }}
            >
              Ungroup
            </MenuItem>
          )}

          <div className="my-1 h-px bg-white/6" />

          <MenuItem
            icon={<Trash2 size={13} />}
            shortcut="Del"
            danger
            onClick={() => {
              deleteNodes(targets)
              clearSelection()
              close()
            }}
          >
            Delete{targets.length > 1 ? ` ${targets.length}` : ''}
          </MenuItem>
        </>
      ) : (
        <MenuItem
          icon={<Plus size={13} />}
          shortcut="N"
          onClick={() => {
            openAddMenu({ screen: { x: menu.x, y: menu.y }, world: menu.world })
            close()
          }}
        >
          Add node here
        </MenuItem>
      )}
    </div>
  )
}
