import { useEffect, useRef, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { IconButton, TextInput } from './primitives'

/**
 * Workspace switcher.
 *
 * Each workspace is an independent graph. Switching flushes the current one to
 * storage first (autosave handles that) and clears undo history, because
 * undoing across a workspace boundary would be nonsense.
 */
export function WorkspacePanel() {
  const overlay = useSessionStore((s) => s.overlay)
  const setOverlay = useSessionStore((s) => s.setOverlay)
  const clearSelection = useSessionStore((s) => s.clearSelection)

  const workspaces = useGraphStore((s) => s.workspaces)
  const workspaceId = useGraphStore((s) => s.workspaceId)
  const workspaceName = useGraphStore((s) => s.workspaceName)
  const openWorkspace = useGraphStore((s) => s.openWorkspace)
  const newWorkspace = useGraphStore((s) => s.newWorkspace)
  const renameWorkspace = useGraphStore((s) => s.renameWorkspace)
  const deleteWorkspace = useGraphStore((s) => s.deleteWorkspace)

  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  const open = overlay === 'workspaces'

  useEffect(() => {
    if (!open) {
      setRenaming(false)
      return
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverlay('none')
    }
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOverlay('none')
    }

    window.addEventListener('keydown', onKey)
    const id = setTimeout(() => window.addEventListener('pointerdown', onDown), 0)

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      clearTimeout(id)
    }
  }, [open, setOverlay])

  if (!open) return null

  return (
    <div
      ref={ref}
      className="void-panel animate-rise pointer-events-auto absolute left-4 top-16 z-50 w-[280px] overflow-hidden rounded-xl"
      role="dialog"
      aria-label="Workspaces"
    >
      <div className="flex items-center justify-between border-b border-white/6 px-3 py-2">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
          Workspaces
        </span>
        <IconButton
          label="New workspace"
          className="h-6 w-6"
          onClick={() => {
            void newWorkspace('New workspace')
            clearSelection()
            setOverlay('none')
          }}
        >
          <Plus size={13} />
        </IconButton>
      </div>

      <div className="max-h-[320px] overflow-y-auto p-1.5">
        {workspaces.map((workspace) => {
          const active = workspace.id === workspaceId

          if (active && renaming) {
            return (
              <div key={workspace.id} className="flex items-center gap-1 p-1">
                <TextInput
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      renameWorkspace(draft.trim() || 'Untitled')
                      setRenaming(false)
                    } else if (e.key === 'Escape') {
                      setRenaming(false)
                    }
                  }}
                  className="text-[13px]"
                />
                <IconButton
                  label="Save name"
                  className="h-7 w-7"
                  onClick={() => {
                    renameWorkspace(draft.trim() || 'Untitled')
                    setRenaming(false)
                  }}
                >
                  <Check size={13} />
                </IconButton>
              </div>
            )
          }

          return (
            <div
              key={workspace.id}
              className={[
                'group flex items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors',
                active ? 'bg-white/8' : 'hover:bg-white/4',
              ].join(' ')}
            >
              <button
                type="button"
                onDoubleClick={() => {
                  if (!active) return
                  setDraft(workspaceName)
                  setRenaming(true)
                }}
                onClick={() => {
                  if (active) return
                  void openWorkspace(workspace.id)
                  clearSelection()
                  setOverlay('none')
                }}
                className="flex-1 truncate text-left"
              >
                <span
                  className={[
                    'block truncate text-[13px]',
                    active ? 'text-mist-100' : 'text-mist-300',
                  ].join(' ')}
                >
                  {active ? workspaceName : workspace.name}
                </span>
                <span className="text-[10px] text-mist-500">
                  {workspace.nodeCount} node{workspace.nodeCount === 1 ? '' : 's'}
                </span>
              </button>

              {workspaces.length > 1 && (
                <button
                  type="button"
                  aria-label={`Delete ${workspace.name}`}
                  onClick={() => void deleteWorkspace(workspace.id)}
                  className="shrink-0 text-mist-500 opacity-0 transition-opacity hover:text-rose-300 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          )
        })}
      </div>

      <p className="border-t border-white/6 px-3 py-2 text-[10px] text-mist-500">
        Double-click the active workspace to rename it.
      </p>
    </div>
  )
}
