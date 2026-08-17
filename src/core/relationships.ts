import type { ConnectionStrength, RelationshipType } from './types'

export interface RelationshipDescriptor {
  type: RelationshipType
  label: string
  color: string
  /** Dashed lines read as "possible / weak / unverified". */
  dashed: boolean
  /** Directional relationships get an arrow head at the target. */
  directed: boolean
}

export const RELATIONSHIP_DESCRIPTORS: Record<
  RelationshipType,
  RelationshipDescriptor
> = {
  relatedTo: {
    type: 'relatedTo',
    label: 'Related to',
    color: '#64748b',
    dashed: false,
    directed: false,
  },
  dependsOn: {
    type: 'dependsOn',
    label: 'Depends on',
    color: '#38bdf8',
    dashed: false,
    directed: true,
  },
  causes: {
    type: 'causes',
    label: 'Causes',
    color: '#fb923c',
    dashed: false,
    directed: true,
  },
  supports: {
    type: 'supports',
    label: 'Supports',
    color: '#4ade80',
    dashed: false,
    directed: true,
  },
  contradicts: {
    type: 'contradicts',
    label: 'Contradicts',
    color: '#f43f5e',
    // The one visually loud relationship. Tension should be legible instantly.
    dashed: true,
    directed: false,
  },
  createdBy: {
    type: 'createdBy',
    label: 'Created by',
    color: '#a78bfa',
    dashed: false,
    directed: true,
  },
  locatedAt: {
    type: 'locatedAt',
    label: 'Located at',
    color: '#2dd4bf',
    dashed: false,
    directed: true,
  },
  knows: {
    type: 'knows',
    label: 'Knows',
    color: '#7dd3fc',
    dashed: false,
    directed: false,
  },
  leadsTo: {
    type: 'leadsTo',
    label: 'Leads to',
    color: '#facc15',
    dashed: false,
    directed: true,
  },
  contains: {
    type: 'contains',
    label: 'Contains',
    color: '#94a3b8',
    dashed: false,
    directed: true,
  },
  custom: {
    type: 'custom',
    label: 'Custom',
    color: '#cbd5e1',
    dashed: true,
    directed: false,
  },
}

export function relationshipFor(
  type: RelationshipType,
): RelationshipDescriptor {
  return RELATIONSHIP_DESCRIPTORS[type] ?? RELATIONSHIP_DESCRIPTORS.relatedTo
}

/** Display text for a connection: user label wins, else the type's name. */
export function connectionLabel(
  type: RelationshipType,
  label?: string,
): string {
  const trimmed = label?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : relationshipFor(type).label
}

/**
 * Resolved line style. `lineWidth` is in *pixels* — drei's Line is Line2-based,
 * so width is screen-space and stays readable at any zoom.
 */
export interface LineStyle {
  color: string
  lineWidth: number
  dashed: boolean
  dashSize: number
  gapSize: number
  opacity: number
}

const STRENGTH_WIDTH: Record<ConnectionStrength, number> = {
  weak: 1,
  normal: 1.8,
  strong: 3.4,
}

const STRENGTH_OPACITY: Record<ConnectionStrength, number> = {
  weak: 0.4,
  normal: 0.62,
  strong: 0.85,
}

export function lineStyleFor(
  type: RelationshipType,
  strength: ConnectionStrength,
): LineStyle {
  const descriptor = relationshipFor(type)
  // Weak connections are always dashed regardless of relationship type;
  // that is what "weak" means visually.
  const dashed = descriptor.dashed || strength === 'weak'

  return {
    color: descriptor.color,
    lineWidth: STRENGTH_WIDTH[strength],
    dashed,
    // Contradiction gets a tighter, more urgent cadence than a plain
    // "unverified" dash.
    dashSize: type === 'contradicts' ? 0.18 : 0.3,
    gapSize: type === 'contradicts' ? 0.12 : 0.22,
    opacity: STRENGTH_OPACITY[strength],
  }
}
