import Fuse, { type IFuseOptions } from 'fuse.js'
import { descriptorFor } from './nodeTypes'
import type { VoidNode } from './types'

/**
 * Fuzzy search across title, type, tags and description — the four fields the
 * brief calls out. The type's *display* label is indexed too, so searching
 * "person" finds people even though the stored value is a slug.
 */

export interface SearchRecord {
  id: string
  title: string
  type: string
  typeLabel: string
  tags: string
  description: string
}

export interface SearchHit {
  node: VoidNode
  score: number
}

function toRecord(node: VoidNode): SearchRecord {
  return {
    id: node.id,
    title: node.title,
    type: node.type,
    typeLabel: descriptorFor(node.type).label,
    tags: node.tags.join(' '),
    description: node.description,
  }
}

const FUSE_OPTIONS: IFuseOptions<SearchRecord> = {
  includeScore: true,
  ignoreLocation: true,
  threshold: 0.38,
  keys: [
    { name: 'title', weight: 0.5 },
    { name: 'tags', weight: 0.2 },
    { name: 'typeLabel', weight: 0.15 },
    { name: 'description', weight: 0.15 },
  ],
}

export function buildSearchIndex(nodes: VoidNode[]): Fuse<SearchRecord> {
  return new Fuse(nodes.map(toRecord), FUSE_OPTIONS)
}

export function searchNodes(
  index: Fuse<SearchRecord>,
  nodes: Record<string, VoidNode>,
  query: string,
  limit = 12,
): SearchHit[] {
  const trimmed = query.trim()
  if (trimmed.length === 0) return []

  return index
    .search(trimmed, { limit })
    .flatMap(({ item, score }) => {
      const node = nodes[item.id]
      return node ? [{ node, score: score ?? 0 }] : []
    })
}
