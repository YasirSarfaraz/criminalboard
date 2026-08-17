import type { NodeType } from './types'

export interface NodeTypeDescriptor {
  type: NodeType
  label: string
  /** Accent colour: the card's frame, its pin, and its dot in the 2D UI. */
  color: string
  /** Half-width of the card in world units, before the node's own multiplier. */
  size: number
  /** Lucide icon name, used by the 2D UI only. */
  icon: string
  hint: string
}

/**
 * Every node is a square card on the wall, so type is carried by the frame
 * colour and the tag printed on the card rather than by a silhouette.
 *
 * The palette sits in a narrow luminance band so no type shouts louder than
 * another in a dark room. Evidence types run cool; the things you write
 * yourself â€” ideas, questions, tasks â€” run warm, which is the distinction that
 * actually matters when you are reading a board: what was found versus what
 * was thought.
 */
export const NODE_TYPE_DESCRIPTORS: Record<NodeType, NodeTypeDescriptor> = {
  person: {
    type: 'person',
    label: 'Person',
    color: '#7dd3fc',
    size: 1.75,
    icon: 'User',
    hint: 'A human actor',
  },
  idea: {
    type: 'idea',
    label: 'Idea',
    color: '#fcd34d',
    size: 1.52,
    icon: 'Lightbulb',
    hint: 'A thought worth keeping',
  },
  problem: {
    type: 'problem',
    label: 'Problem',
    color: '#fb7185',
    size: 1.52,
    icon: 'AlertTriangle',
    hint: 'Something blocking progress',
  },
  task: {
    type: 'task',
    label: 'Task',
    color: '#86efac',
    size: 1.4,
    icon: 'CheckSquare',
    hint: 'Work to be done',
  },
  event: {
    type: 'event',
    label: 'Event',
    color: '#c4b5fd',
    size: 1.68,
    icon: 'Calendar',
    hint: 'Something that happened',
  },
  location: {
    type: 'location',
    label: 'Location',
    color: '#5eead4',
    size: 1.6,
    icon: 'MapPin',
    hint: 'A place',
  },
  document: {
    type: 'document',
    label: 'Document',
    color: '#e2e8f0',
    size: 1.52,
    icon: 'FileText',
    hint: 'A source or file',
  },
  image: {
    type: 'image',
    label: 'Image',
    color: '#f0abfc',
    size: 1.68,
    icon: 'Image',
    hint: 'A picture',
  },
  website: {
    type: 'website',
    label: 'Website',
    color: '#93c5fd',
    size: 1.45,
    icon: 'Globe',
    hint: 'A link',
  },
  organization: {
    type: 'organization',
    label: 'Organization',
    color: '#fdba74',
    size: 1.68,
    icon: 'Building2',
    hint: 'A company or group',
  },
  question: {
    type: 'question',
    label: 'Question',
    color: '#a5b4fc',
    size: 1.52,
    icon: 'HelpCircle',
    hint: 'An open unknown',
  },
  note: {
    type: 'note',
    label: 'Note',
    color: '#cbd5e1',
    size: 1.4,
    icon: 'StickyNote',
    hint: 'Loose text',
  },
  custom: {
    type: 'custom',
    label: 'Custom',
    color: '#94a3b8',
    size: 1.52,
    icon: 'Sparkles',
    hint: 'Anything else',
  },
}

export function descriptorFor(type: NodeType): NodeTypeDescriptor {
  return NODE_TYPE_DESCRIPTORS[type] ?? NODE_TYPE_DESCRIPTORS.custom
}

export function colorFor(type: NodeType, override?: string): string {
  return override ?? descriptorFor(type).color
}

