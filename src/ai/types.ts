import type { Connection, NodeType, RelationshipType, VoidNode } from '@/core/types'

/**
 * The AI seam.
 *
 * v1 ships no AI. What it ships is the shape of it, so that adding extraction
 * or suggestion later is an adapter behind these interfaces rather than a
 * rewrite of the store.
 *
 * The important constraint: a provider never mutates the graph. It returns
 * *proposals* — plain data the user reviews and accepts. That keeps AI output
 * on the same footing as any other input and keeps the graph the user's.
 */

export interface ExtractedEntity {
  title: string
  type: NodeType
  description?: string
  tags?: string[]
  /** 0–1. Surfaced to the user so low-confidence guesses are visibly hedged. */
  confidence: number
}

export interface ExtractedRelationship {
  sourceTitle: string
  targetTitle: string
  relationshipType: RelationshipType
  label?: string
  confidence: number
}

export interface ExtractionResult {
  entities: ExtractedEntity[]
  relationships: ExtractedRelationship[]
}

export interface SuggestedConnection {
  sourceNodeId: string
  targetNodeId: string
  relationshipType: RelationshipType
  reason: string
  confidence: number
}

export interface NetworkSummary {
  headline: string
  body: string
  /** Nodes the model considers structurally central to this network. */
  keyNodeIds: string[]
}

export interface GraphContext {
  nodes: VoidNode[]
  connections: Connection[]
}

/** Turn a document or block of text into a proposed subgraph. */
export interface EntityExtractor {
  extract(text: string, signal?: AbortSignal): Promise<ExtractionResult>
}

/** Propose links the user has not drawn yet. */
export interface RelationshipSuggester {
  suggest(
    context: GraphContext,
    signal?: AbortSignal,
  ): Promise<SuggestedConnection[]>
}

/** Describe a selected network in prose. */
export interface NetworkSummarizer {
  summarize(
    context: GraphContext,
    signal?: AbortSignal,
  ): Promise<NetworkSummary>
}

export interface AIProvider {
  readonly name: string
  readonly available: boolean
  readonly extractor?: EntityExtractor
  readonly suggester?: RelationshipSuggester
  readonly summarizer?: NetworkSummarizer
}
