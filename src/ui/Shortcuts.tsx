import { useSessionStore } from '@/store/useSessionStore'
import { Kbd } from './primitives'

const GROUPS: Array<{ title: string; items: Array<[string, string[]]> }> = [
  {
    title: 'Canvas',
    items: [
      ['Orbit', ['Drag']],
      ['Pan', ['Right', 'drag']],
      ['Zoom', ['Scroll']],
      ['Frame all', ['Space']],
    ],
  },
  {
    title: 'Connecting',
    items: [
      ['Shift + drag a node', ['Shift', 'drag']],
      ['Or: select, then', ['C']],
      ['Or: drag the handle', ['⊙']],
      ['Cancel', ['Esc']],
    ],
  },
  {
    title: 'Nodes',
    items: [
      ['Move a node', ['Drag', 'body']],
      ['Move in depth', ['Alt', 'drag']],
      ['New node', ['N']],
      ['Duplicate', ['⌘', 'D']],
      ['Delete', ['Del']],
      ['Open & focus', ['Double-click']],
    ],
  },
  {
    title: 'Selection',
    items: [
      ['Add to selection', ['⌘', 'click']],
      ['Trace path between 2', ['Select', '2']],
      ['Select all', ['⌘', 'A']],
      ['Focus network', ['F']],
      ['Deselect', ['Esc']],
    ],
  },
  {
    title: 'Everything else',
    items: [
      ['Search', ['⌘', 'K']],
      ['Undo', ['⌘', 'Z']],
      ['Redo', ['⌘', '⇧', 'Z']],
      ['This panel', ['?']],
    ],
  },
]

export function Shortcuts() {
  const overlay = useSessionStore((s) => s.overlay)
  const setOverlay = useSessionStore((s) => s.setOverlay)

  if (overlay !== 'shortcuts') return null

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 grid place-items-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={() => setOverlay('none')}
    >
      <div
        className="void-panel animate-rise w-[min(620px,100%)] rounded-xl p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Keyboard shortcuts"
      >
        <h2 className="mb-5 text-[11px] font-medium uppercase tracking-[0.16em] text-mist-500">
          Shortcuts
        </h2>

        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 text-[11px] font-medium text-accent/80">
                {group.title}
              </h3>

              <dl className="space-y-1.5">
                {group.items.map(([label, keys]) => (
                  <div key={label} className="flex items-center justify-between gap-4">
                    <dt className="text-[12.5px] text-mist-300">{label}</dt>
                    <dd className="flex shrink-0 items-center gap-1">
                      {keys.map((key, i) => (
                        <Kbd key={`${key}-${i}`}>{key}</Kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
