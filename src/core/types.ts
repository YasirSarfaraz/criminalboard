/**
 * The domain model for VOID.
 *
 * This module is deliberately free of React, three.js and any storage concern.
 * Everything downstream — the 3D scene, the UI, the persistence adapters —
 * depends on these types rather than on each other.
 */

export const NODE_TYPES = [
  'person',
  'idea',
  'problem',
  'task',
  'event',
  'location',
  'document',
  'image',
  'website',
  'organization',
  'question',
  'note',
  'custom',
] as const

export type NodeType = (typeof NODE_TYPES)[number]

export const RELATIONSHIP_TYPES = [
  'relatedTo',
  'dependsOn',
  'causes',
  'supports',
  'contradicts',
  'createdBy',
  'locatedAt',
  'knows',
  'leadsTo',
  'contains',
  'custom',
] as const

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number]

/** Drives line weight and dash pattern. See `core/relationships.ts`. */
export type ConnectionStrength = 'weak' | 'normal' | 'strong'

export type Vec3 = [number, number, number]

/**
 * A single claim, and where it came from.
 *
 * This is the line between a case file and a mind map. A board that asserts
 * "her phone pinged near the docks" without recording *how we know* is a rumour
 * with good typography. Every assertion carries its sources, how confident we
 * are, and who put it there.
 */
/**
 * A citation.
 *
 * The `url` is what turns provenance from a claim into something checkable —
 * a source you cannot open is only marginally better than no source at all.
 */
export interface Source {
  label: string
  url?: string
}

export interface SourcedFact {
  id: string
  text: string
  /** Citations: an exhibit number, a witness, a system — ideally with a link. */
  sources: Source[]
  confidence: ConnectionStrength
  addedBy: string
  addedAt: string
}

/** One line of the provenance record. Append-only by intent. */
export interface AuditEntry {
  id: string
  text: string
  actor: string
  at: string
}

/** Short status markers shown on the card and in the rail. */
export type NodeFlag = 'key' | 'lead' | 'missing' | 'pending'

export interface VoidNode {
  id: string
  type: NodeType
  title: string
  description: string
  position: Vec3
  /** Multiplier on the type's base radius. 0.5–2.5 in practice. */
  scale: number
  /** Overrides the type's default colour when set. */
  color?: string
  tags: string[]
  /** ISO 8601. Optional — powers date filtering and, later, timeline mode. */
  date?: string
  /** Photograph for the card. A URL, never a blob. */
  imageUrl?: string
  /** Where to read more — a case file, an archive record, an article. */
  url?: string
  groupId?: string
  metadata: Record<string, unknown>
  notes: string

  /** Individually sourced claims about this entity. */
  facts: SourcedFact[]
  flags: NodeFlag[]
  audit: AuditEntry[]
  addedBy: string
  /**
   * Drafted by the assistant and awaiting a human decision. Proposed entities
   * render as ghosts and are excluded from counts until accepted.
   */
  proposed?: boolean

  createdAt: string
  updatedAt: string
}

export interface Connection {
  id: string
  sourceNodeId: string
  targetNodeId: string
  relationshipType: RelationshipType
  /** User-editable. Falls back to the relationship type's display name. */
  label?: string
  strength: ConnectionStrength
  /** What establishes this link. Empty means asserted without a source. */
  sources: Source[]
  addedBy: string
  addedAt: string
  proposed?: boolean
  metadata: Record<string, unknown>
}

export interface NodeGroup {
  id: string
  name: string
  color: string
}

export interface Workspace {
  id: string
  name: string
  /** One-line case brief, shown in the top bar. */
  summary?: string
  nodes: Record<string, VoidNode>
  connections: Record<string, Connection>
  groups: Record<string, NodeGroup>
  createdAt: string
  updatedAt: string
}

/** Lightweight row for the workspace switcher — avoids loading every graph. */
export interface WorkspaceSummary {
  id: string
  name: string
  nodeCount: number
  updatedAt: string
}
