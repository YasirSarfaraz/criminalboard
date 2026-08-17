import { clsx } from 'clsx'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

/**
 * The small set of shared surfaces every panel is built from.
 *
 * Keeping these in one place is what stops a minimal interface drifting into
 * five slightly different button styles.
 */

export function IconButton({
  className,
  active,
  label,
  children,
  ...rest
}: ComponentPropsWithoutRef<'button'> & {
  active?: boolean
  label: string
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={clsx(
        'grid h-9 w-9 place-items-center rounded-lg text-mist-300',
        'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'hover:bg-white/6 hover:text-mist-100 active:scale-95',
        active && 'bg-white/10 text-accent',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Panel({
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={clsx('void-panel rounded-xl', className)}
      {...rest}
    >
      {children}
    </div>
  )
}

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-mist-500">
        {label}
      </span>
      {children}
    </label>
  )
}

export function TextInput({
  className,
  ...rest
}: ComponentPropsWithoutRef<'input'>) {
  return (
    <input
      className={clsx(
        'void-field w-full px-2.5 py-1.5 text-sm text-mist-100',
        'placeholder:text-mist-500',
        className,
      )}
      {...rest}
    />
  )
}

export function TextArea({
  className,
  ...rest
}: ComponentPropsWithoutRef<'textarea'>) {
  return (
    <textarea
      className={clsx(
        'void-field w-full resize-none px-2.5 py-1.5 text-sm leading-relaxed text-mist-100',
        'placeholder:text-mist-500',
        className,
      )}
      {...rest}
    />
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <span className="void-key">{children}</span>
}

export function MenuItem({
  icon,
  children,
  shortcut,
  danger,
  className,
  ...rest
}: ComponentPropsWithoutRef<'button'> & {
  icon?: ReactNode
  shortcut?: string
  danger?: boolean
}) {
  return (
    <button
      type="button"
      className={clsx(
        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px]',
        'transition-colors duration-150',
        danger
          ? 'text-rose-300/90 hover:bg-rose-500/12 hover:text-rose-200'
          : 'text-mist-300 hover:bg-white/6 hover:text-mist-100',
        className,
      )}
      {...rest}
    >
      {icon && <span className="shrink-0 opacity-70">{icon}</span>}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && (
        <span className="shrink-0 text-[10px] tracking-wide text-mist-500">
          {shortcut}
        </span>
      )}
    </button>
  )
}

/** A dot in a node type's colour. Used anywhere a type is named. */
export function TypeDot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: `0 0 ${size}px ${color}66`,
      }}
    />
  )
}
