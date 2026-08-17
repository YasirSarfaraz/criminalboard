import { useEffect } from 'react'
import { boundsOf } from '@/core/graph'
import { redo, undo, useGraphStore } from '@/store/useGraphStore'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'

/**
 * Global shortcuts.
 *
 * Deliberately bound at the window rather than on a focused element, with one
 * guard: anything typed while a text field has focus belongs to that field.
 * Without that check, naming a node "Note" would delete it on the N.
 */

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false

  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

export function useKeyboard() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const session = useSessionStore.getState()
      const graph = useGraphStore.getState()
      const mod = event.metaKey || event.ctrlKey

      // Cmd+K must work even from inside the inspector's fields.
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        session.setOverlay(session.overlay === 'search' ? 'none' : 'search')
        return
      }

      if (isTypingTarget(event.target)) return

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }

      if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        if (session.selectedIds.length === 0) return
        const created = graph.duplicateNodes(session.selectedIds)
        session.selectMany(created)
        return
      }

      if (mod && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        session.selectMany(Object.keys(graph.nodes))
        return
      }

      switch (event.key) {
        case 'n':
        case 'N': {
          event.preventDefault()
          session.openAddMenu({
            screen: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
            world: cameraAnchor.position,
          })
          break
        }

        case 'c':
        case 'C': {
          // Arm click-to-connect from the selected node — the no-drag route to
          // a connection, and the one that survives a trackpad.
          const id = session.selectedIds[0]
          if (!id || session.selectedIds.length !== 1) break
          event.preventDefault()
          session.beginConnect(id)
          break
        }

        case 'f':
        case 'F': {
          const id = session.selectedIds[0]
          const node = id ? graph.nodes[id] : undefined
          if (!node) break

          event.preventDefault()
          if (session.focusedId === node.id) {
            session.setFocused(null)
          } else {
            session.setFocused(node.id)
            session.flyTo(node.position, 9)
          }
          break
        }

        case ' ': {
          event.preventDefault()
          const bounds = boundsOf(Object.values(graph.nodes))
          session.setFocused(null)
          session.flyTo(bounds.center, bounds.radius * 2.6 + 8)
          break
        }

        case 'Delete':
        case 'Backspace': {
          if (session.selectedIds.length === 0) break
          event.preventDefault()
          graph.deleteNodes(session.selectedIds)
          session.clearSelection()
          break
        }

        case '?': {
          event.preventDefault()
          session.setOverlay(
            session.overlay === 'shortcuts' ? 'none' : 'shortcuts',
          )
          break
        }

        case 'Escape': {
          event.preventDefault()
          // Unwind one layer at a time rather than dismissing everything.
          if (session.connectFrom) session.cancelConnect()
          else if (session.overlay !== 'none') session.setOverlay('none')
          else if (session.addMenuAt) session.openAddMenu(null)
          else if (session.contextMenu) session.closeContextMenu()
          else if (session.focusedId) session.setFocused(null)
          else session.clearSelection()
          break
        }

        default:
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
