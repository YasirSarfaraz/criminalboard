import { Sparkles } from 'lucide-react'
import { useSessionStore } from '@/store/useSessionStore'
import { Inspector } from './Inspector'
import { ConnectionInspector } from './ConnectionInspector'
import { Assistant } from './Assistant'

/**
 * The right panel.
 *
 * Detail and Assistant share one surface rather than living in separate modes,
 * so you can describe the case and look at it in the same breath. A pending
 * proposal marks the tab, because a batch waiting for review is the one thing
 * here you must not be able to forget about.
 */
export function RightPanel() {
  const tab = useSessionStore((s) => s.rightTab)
  const setTab = useSessionStore((s) => s.setRightTab)
  const thread = useSessionStore((s) => s.thread)

  const pending = thread.some((m) => m.items && !m.resolved)

  return (
    <aside className="void-panel pointer-events-auto absolute bottom-0 right-0 top-14 z-20 flex w-[360px] flex-col rounded-none border-y-0 border-r-0">
      <div className="flex shrink-0 items-center gap-1 border-b border-white/6 px-2 pt-2">
        {(['detail', 'assistant'] as const).map((id) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={[
                'relative flex items-center gap-1.5 px-3.5 py-2.5 text-[12px] transition-colors',
                active ? 'text-mist-100' : 'text-mist-500 hover:text-mist-300',
              ].join(' ')}
            >
              {id === 'assistant' && (
                <Sparkles size={11} className={active ? 'text-accent' : ''} />
              )}
              {id === 'detail' ? 'Detail' : 'Assistant'}
              {id === 'assistant' && pending && (
                <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-accent" />
              )}
              {active && (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />
              )}
            </button>
          )
        })}
      </div>

      {tab === 'detail' ? (
        <div className="relative min-h-0 flex-1">
          <Inspector />
          <ConnectionInspector />
        </div>
      ) : (
        <Assistant />
      )}
    </aside>
  )
}
