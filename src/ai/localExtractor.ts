import type { NodeType, RelationshipType } from '@/core/types'
import type {
  EntityExtractor,
  ExtractedEntity,
  ExtractedRelationship,
  ExtractionResult,
} from './types'

/**
 * A local, rule-based extractor.
 *
 * This ships as the default provider so the assistant works the moment you
 * open the app — no key, no network, and no case data leaving the machine,
 * which for anything resembling real police material is the only defensible
 * default. It is genuinely useful for the job it does: turning a paragraph of
 * "here's what happened" into a first draft of the board.
 *
 * It is a heuristic, and it says so. Everything it produces is proposed at low
 * confidence for a human to accept, correct or throw away — see `ai/types.ts`
 * for why a provider is never allowed to write to the graph directly.
 *
 * Swapping in a language model means implementing the same interface; nothing
 * downstream changes.
 */

const ORG_SUFFIX =
  /\b(holdings?|trust|ltd|limited|inc|llc|gmbh|s\.?a\.?|group|partners|bank|savings|financial|corporation|corp|company|co|freight|logistics|shipping|haulage|industries|ventures|capital|associates|services|solutions|enterprises|agency|consultanc(?:y|ies)|foundation|syndicate)\b/i

const PLACE_HINT =
  /\b(street|road|avenue|pier|dock|docks|warehouse|office|airport|station|hotel|port|terminal|depot|yard|house|building)\b/i

const TITLE_PREFIX = /\b(mr|mrs|ms|miss|dr|prof|sgt|det|dci|ds|dc|inspector)\.?\s+$/i

const MONTHS =
  'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec'

const DATE_RE = new RegExp(
  `\\b(\\d{1,2}\\s+(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2}|\\d{4}-\\d{2}-\\d{2})\\b`,
  'gi',
)

const MONEY_RE =
  /(?:[€$£]\s?\d[\d,.]*\s?(?:m|k|bn|million|thousand|billion)?|\b\d[\d,.]*\s?(?:euros?|dollars?|pounds?)\b)/gi

/** Words that start a sentence or follow punctuation — never a name on their own. */
const STOPWORDS = new Set([
  'the', 'a', 'an', 'he', 'she', 'they', 'it', 'we', 'i', 'this', 'that',
  'there', 'then', 'when', 'where', 'who', 'what', 'why', 'how', 'his', 'her',
  'their', 'our', 'my', 'and', 'but', 'so', 'if', 'on', 'in', 'at', 'to',
  'from', 'by', 'for', 'with', 'was', 'were', 'is', 'are', 'has', 'had',
  'three', 'two', 'one', 'four', 'five', 'no', 'not', 'after', 'before',
  // Sentence openers. These lead a proper-noun run often enough that without
  // them "On 12 March 2024 Marcus Reyes" is read as one very long name.
  'however', 'meanwhile', 'later', 'during', 'according', 'both', 'several',
  'following', 'shortly', 'subsequently', 'earlier', 'since', 'while',
  'although', 'despite', 'under', 'over', 'between', 'within', 'about',
  'around', 'once', 'first', 'next', 'last', 'all', 'some', 'many', 'most',
  'each', 'every', 'another', 'other', 'of',
  // Months and weekdays are dates, not entities. Without these, "on 3 March"
  // quietly becomes a node called "March" sitting on the board.
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
])

interface Candidate {
  name: string
  type: NodeType
  sentence: string
}

/** Proper-noun runs: "Elena Sarkisyan", "Meridian Holdings", "Pier 14". */
function findProperNouns(sentence: string): string[] {
  const found: string[] = []
  const re = /\b([A-Z][\w''-]*(?:\s+(?:of|de|van|der|the)\s+)?(?:\s+[A-Z][\w''-]*|\s+\d+)*)/g
  let match: RegExpExecArray | null

  while ((match = re.exec(sentence)) !== null) {
    const raw = (match[1] ?? '').trim()
    if (!raw) continue

    // The run greedily swallows whatever opened the sentence, so "On 12 March
    // 2024 Marcus Reyes withdrew…" arrives as a single match. Peel the opener
    // off rather than rejecting the run, which used to lose the name with it.
    const words = raw.split(/\s+/)
    while (words.length > 0) {
      const head = words[0]?.toLowerCase() ?? ''
      if (STOPWORDS.has(head) || /^\d+$/.test(head)) words.shift()
      else break
    }
    // A trailing year belongs to the date, not to the name.
    while (words.length > 1 && /^\d{4}$/.test(words[words.length - 1] ?? '')) {
      words.pop()
    }
    if (words.length === 0) continue

    const name = words.join(' ')
    if (words.length === 1 && name.length < 3) continue

    found.push(name)
  }

  return found
}

function classify(name: string, sentence: string, before: string): NodeType {
  if (ORG_SUFFIX.test(name)) return 'organization'
  if (PLACE_HINT.test(name)) return 'location'
  if (TITLE_PREFIX.test(before)) return 'person'

  // "at the Zurich office", "in Rotterdam"
  const at = new RegExp(`\\b(?:at|in|near|from)\\s+(?:the\\s+)?${escape(name)}`, 'i')
  if (at.test(sentence) && !/\bworks?\s+(?:at|for)\b/i.test(sentence)) return 'location'

  // Two capitalised words with no other signal reads as a person.
  return name.split(/\s+/).length >= 2 ? 'person' : 'custom'
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Verb cues, in priority order — first match wins. */
const RELATION_CUES: Array<[RegExp, RelationshipType, string]> = [
  [/\b(contradict|disput|denies|denied|conflicts?)\b/i, 'contradicts', 'contradicts'],
  [/\b(owns?|owned|controls?|subsidiar|parent of)\b/i, 'contains', 'owns'],
  [/\b(paid|transferr?ed|sent|moved|wired)\b/i, 'leadsTo', 'paid'],
  [/\b(audit|audited|investigat)\w*\b/i, 'relatedTo', 'audited'],
  [/\b(work(?:s|ed)?\s+(?:at|for)|employ)\w*\b/i, 'createdBy', 'works at'],
  [/\b(met|knows?|knew|spoke|contacted|called)\b/i, 'knows', 'knows'],
  [/\b(saw|seen|spotted|witness)\w*\b/i, 'supports', 'witnessed'],
  [/\b(at|in|near)\b/i, 'locatedAt', 'at'],
]

export const localExtractor: EntityExtractor = {
  async extract(text: string): Promise<ExtractionResult> {
    const sentences = text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const byName = new Map<string, Candidate>()
    const entities: ExtractedEntity[] = []
    const relationships: ExtractedRelationship[] = []
    /*
      Single capitalised words carrying no other signal — "Vasquez", "CCTV",
      "Reyes". Each is either a short reference to a name given in full
      somewhere else, or not an entity at all. Held back here and settled once
      the whole text has been read, because the full name frequently appears in
      a later sentence than the bare surname.
    */
    const unsettled = new Set<string>()

    for (const sentence of sentences) {
      const names = findProperNouns(sentence)
      const inSentence: string[] = []

      for (const name of names) {
        const at = sentence.indexOf(name)
        const before = sentence.slice(Math.max(0, at - 12), at)
        const type = classify(name, sentence, before)

        const key = name.toLowerCase()
        if (type === 'custom') unsettled.add(key)
        if (!byName.has(key)) {
          byName.set(key, { name, type, sentence })
          entities.push({
            title: name,
            type,
            description: sentence,
            tags: [],
            // Heuristics, and honest about it. Everything lands unverified.
            confidence: type === 'custom' ? 0.35 : 0.6,
          })
        }
        inSentence.push(name)
      }

      // Money and dates become events in their own right — the two things a
      // case timeline is actually built from.
      const money = sentence.match(MONEY_RE);
      const dates = sentence.match(DATE_RE);

      if (money && money[0]) {
        const title = `Payment — ${money[0].trim()}`
        if (!byName.has(title.toLowerCase())) {
          byName.set(title.toLowerCase(), { name: title, type: 'event', sentence })
          entities.push({
            title, type: 'event', description: sentence, tags: ['money'], confidence: 0.7,
          })
          for (const other of inSentence) {
            relationships.push({
              sourceTitle: other, targetTitle: title,
              relationshipType: 'relatedTo', label: 'involved in', confidence: 0.45,
            })
          }
        }
      }

      if (dates && dates[0] && inSentence.length > 0) {
        const first = inSentence[0]
        if (first) {
          relationships.push({
            sourceTitle: first, targetTitle: first,
            relationshipType: 'relatedTo', label: `dated ${dates[0]}`, confidence: 0.5,
          })
        }
      }

      // Link everything named in the same sentence, using the strongest verb
      // cue present. Co-occurrence is weak evidence, hence the low confidence.
      let rel: RelationshipType = 'relatedTo'
      let label = 'mentioned with'
      for (const [re, type, lbl] of RELATION_CUES) {
        if (re.test(sentence)) { rel = type; label = lbl; break }
      }

      for (let i = 0; i < inSentence.length - 1; i++) {
        const a = inSentence[i]
        const b = inSentence[i + 1]
        if (!a || !b || a === b) continue
        relationships.push({
          sourceTitle: a, targetTitle: b,
          relationshipType: rel, label, confidence: 0.4,
        })
      }
    }

    /*
      Settle the bare single words. One that matches the first or last word of
      a name given in full is the same entity — "Vasquez" is "Elena Vasquez",
      not a second card standing next to her. One that matches nothing is
      dropped along with its links; a lone "CCTV" on the board is noise, and
      noise is worse than a gap because it looks like a finding.
    */
    const fullNames = entities.filter((e) => e.title.includes(' '))
    const alias = new Map<string, string>()
    for (const key of unsettled) {
      const hit = fullNames.find((e) => {
        const parts = e.title.toLowerCase().split(/\s+/)
        return parts[0] === key || parts[parts.length - 1] === key
      })
      if (hit) alias.set(key, hit.title)
    }

    const resolve = (title: string) => alias.get(title.toLowerCase()) ?? title
    const kept = entities.filter((e) => !unsettled.has(e.title.toLowerCase()))
    const live = new Set(kept.map((e) => e.title))

    const seen = new Set<string>()
    const clean = relationships
      .map((r) => ({
        ...r,
        sourceTitle: resolve(r.sourceTitle),
        targetTitle: resolve(r.targetTitle),
      }))
      // Self-links exist only to carry a date; they were never edges.
      .filter((r) => r.sourceTitle !== r.targetTitle)
      .filter((r) => live.has(r.sourceTitle) && live.has(r.targetTitle))
      .filter((r) => {
        // Folding a surname into its full name can produce the same edge twice.
        const key = `${r.sourceTitle} ${r.targetTitle} ${r.relationshipType}`
        const reverse = `${r.targetTitle} ${r.sourceTitle} ${r.relationshipType}`
        if (seen.has(key) || seen.has(reverse)) return false
        seen.add(key)
        return true
      })

    return { entities: kept, relationships: clean }
  },
}

/**
 * Questions the extractor could not answer.
 *
 * Surfacing an unknown as an explicit open question is more useful — and far
 * more honest — than inventing a plausible entity to fill the hole.
 */
export function openQuestions(text: string): string[] {
  const questions: string[] = []
  const lower = text.toLowerCase()

  if (MONEY_RE.test(text) && !/\b(authoris|approv|signator|sign(?:ed)?)\w*\b/i.test(lower)) {
    questions.push('Who authorised the payment?')
  }
  if (/\b(missing|disappear|vanish)\w*\b/i.test(lower)) {
    questions.push('When was the last confirmed sighting?')
  }
  if (/\b(shell|front company|no employees)\b/i.test(lower)) {
    questions.push('Who is the beneficial owner?')
  }
  MONEY_RE.lastIndex = 0
  DATE_RE.lastIndex = 0

  return questions
}
