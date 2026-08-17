import { createId, nowISO } from '@/core/id'
import type {
  AuditEntry,
  Connection,
  ConnectionStrength,
  NodeType,
  RelationshipType,
  Source,
  SourcedFact,
  Vec3,
  VoidNode,
  Workspace,
} from '@/core/types'

/** Who gets recorded as the author when nothing else is specified. */
export const LOCAL_ACTOR = 'You'
export const ASSISTANT_ACTOR = 'Assistant'

/** Accepts a bare label or a label with a link, so callers can be terse. */
export type SourceInput = string | Source

export function toSource(input: SourceInput): Source {
  return typeof input === 'string' ? { label: input } : input
}

export function createFact(
  text: string,
  sources: SourceInput[] = [],
  confidence: ConnectionStrength = 'normal',
  addedBy = LOCAL_ACTOR,
): SourcedFact {
  return {
    id: createId('f'),
    text,
    sources: sources.map(toSource),
    confidence,
    addedBy,
    addedAt: nowISO(),
  }
}

export function createAudit(text: string, actor = LOCAL_ACTOR): AuditEntry {
  return { id: createId('a'), text, actor, at: nowISO() }
}

export function createNode(
  partial: Partial<VoidNode> & { type: NodeType; position: Vec3 },
): VoidNode {
  const timestamp = nowISO()
  const addedBy = partial.addedBy ?? LOCAL_ACTOR

  return {
    id: createId('n'),
    title: 'Untitled',
    description: '',
    scale: 1,
    tags: [],
    metadata: {},
    notes: '',
    facts: [],
    flags: [],
    audit: [createAudit('Created', addedBy)],
    addedBy,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...partial,
  }
}

export function createConnection(
  sourceNodeId: string,
  targetNodeId: string,
  relationshipType: RelationshipType = 'relatedTo',
  strength: ConnectionStrength = 'normal',
  label?: string,
  sources: SourceInput[] = [],
  addedBy = LOCAL_ACTOR,
): Connection {
  return {
    id: createId('c'),
    sourceNodeId,
    targetNodeId,
    relationshipType,
    strength,
    label,
    sources: sources.map(toSource),
    addedBy,
    addedAt: nowISO(),
    metadata: {},
  }
}

export function createWorkspace(name = 'Untitled case'): Workspace {
  const timestamp = nowISO()

  return {
    id: createId('w'),
    name,
    nodes: {},
    connections: {},
    groups: {},
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export function indexById<T extends { id: string }>(
  items: T[],
): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]))
}
