import { descriptorFor } from '@/core/nodeTypes'
import type { VoidNode } from '@/core/types'

/**
 * Card geometry, in one place.
 *
 * The renderer, the layout solver and the connector trimming all need to agree
 * on how big a card is. When those three disagreed, cards overlapped, strings
 * vanished under them, and the board became unreadable — so the numbers live
 * here and everything reads them.
 *
 * Proportions follow the design: a landscape photograph, a printed label
 * beneath it, and a provenance strip along the bottom.
 */
export const CARD = {
  plate: '#161a24',
  foot: '#0b0e15',
  accent: '#4da3ff',
  teal: '#35d6c0',
  amber: '#f2b441',
  dimText: '#5c6675',
} as const

export interface CardMetrics {
  /** Overall card width. */
  w: number
  /** Overall card height. */
  h: number
  photoH: number
  plateH: number
  footH: number
  /** Y centres, relative to the card's own centre. */
  photoY: number
  plateY: number
  footY: number
  /** Top edge of the label plate. */
  plateTop: number
  pad: number
  border: number
}

export function cardMetrics(node: VoidNode): CardMetrics {
  const w = descriptorFor(node.type).size * 2.6 * node.scale

  const photoH = w * 0.6
  const plateH = w * 0.52
  const footH = w * 0.13
  const h = photoH + plateH + footH

  const photoY = h / 2 - photoH / 2
  const plateY = h / 2 - photoH - plateH / 2
  const footY = -h / 2 + footH / 2

  return {
    w,
    h,
    photoH,
    plateH,
    footH,
    photoY,
    plateY,
    footY,
    plateTop: plateY + plateH / 2,
    pad: w * 0.055,
    border: w * 0.014,
  }
}
