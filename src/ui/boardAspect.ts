/** Width of the case rail, and of the right panel, in CSS pixels. */
export const RAIL_WIDTH = 268
export const PANEL_WIDTH = 360
export const TOPBAR_HEIGHT = 56

/**
 * Aspect ratio of the board area — the window minus the chrome.
 *
 * Framing against the *window* rather than the board puts a third of the case
 * behind the panels, so anything that positions the camera has to reason about
 * the visible region instead.
 */
export function boardAspect(): number {
  const w = Math.max(window.innerWidth - RAIL_WIDTH - PANEL_WIDTH, 200)
  const h = Math.max(window.innerHeight - TOPBAR_HEIGHT, 200)
  return w / h
}
