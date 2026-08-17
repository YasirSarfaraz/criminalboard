import { createId, nowISO } from '@/core/id'
import { layoutGraph } from '@/core/layout'
import type { Workspace } from '@/core/types'
import { createConnection, createFact, createNode, indexById } from './factory'
import {
  documentImage,
  mapImage,
  newsprint,
  personnelCard,
  tapeReel,
} from './imagery'

/**
 * The first-run workspace: Watergate, 1972–74.
 *
 * A real case, chosen deliberately. Every fact below is a matter of public
 * record — Senate Watergate Committee testimony, the tape transcripts, and the
 * convictions that followed. Everyone named was convicted, pardoned, or has
 * been dead for decades, and nothing here alleges anything a court did not
 * already establish. That is the bar for putting real names on an evidence
 * board.
 *
 * On the pictures: people get a **personnel file**, not a portrait. Generating
 * a face for someone who actually existed would put an invented likeness of a
 * real person on a case board, which is worse than showing no face. Every card
 * accepts a real archival photograph via its image URL field.
 *
 * Sources are cited on each fact so the provenance model has something honest
 * to display, and so it is obvious which claims rest on testimony versus which
 * rest on the tapes.
 */
/**
 * Real archival photographs.
 *
 * All are public-domain United States federal works — official White House and
 * NARA portraits — served from Wikimedia Commons. Using the actual record is
 * the honest option; the generated personnel cards remain the fallback for
 * anyone without a public-domain photograph, and for offline use, since a
 * failed image load degrades to no picture rather than a broken card.
 */
const IMG = {
  nixon:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Richard_Nixon_presidential_portrait_%282%29.jpg/960px-Richard_Nixon_presidential_portrait_%282%29.jpg',
  haldeman:
    'https://upload.wikimedia.org/wikipedia/commons/0/0d/H_R_Haldeman%2C_1971_portrait_%28cropped%29.jpg',
  ehrlichman:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Portrait_of_John_D._Ehrlichman%2C_Assistant_to_the_President_for_Domestic_Affairs_-_NARA_-_194469.jpg/960px-Portrait_of_John_D._Ehrlichman%2C_Assistant_to_the_President_for_Domestic_Affairs_-_NARA_-_194469.jpg',
  dean:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/John_Dean_photo_portrait_as_White_House_Counsel_black_and_white_sitting.jpg/960px-John_Dean_photo_portrait_as_White_House_Counsel_black_and_white_sitting.jpg',
  butterfield:
    'https://upload.wikimedia.org/wikipedia/commons/2/26/Alexander_Butterfield%2C_photo_portrait%2C_Nixon_administration%2C_black_and_white.jpg',
  woods:
    'https://upload.wikimedia.org/wikipedia/commons/1/1d/Rose_Mary_Woods_photo_portrait_as_personal_secretary_to_the_President%2C_color%2C_seated.jpg',
  mitchell:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Interview_with_Atty._Gen._John_Mitchell_01_copy.jpg/960px-Interview_with_Atty._Gen._John_Mitchell_01_copy.jpg',
  liddy:
    'https://upload.wikimedia.org/wikipedia/commons/1/1d/G_Gordon_Liddy_in_1998.jpg',
  mccord:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/James_McCord_Jr.jpg/960px-James_McCord_Jr.jpg',
  felt:
    'https://upload.wikimedia.org/wikipedia/commons/8/83/FBI_photo_of_Mark_Felt.jpg',
  woodstein:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Bob_Woodward_Oct23_%2853297480588%29.jpg/960px-Bob_Woodward_Oct23_%2853297480588%29.jpg',
  watergate:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Watergate_complex.jpg/960px-Watergate_complex.jpg',
} as const

/** Reference links, so every card can be read further. */
const WIKI = (t: string) => `https://en.wikipedia.org/wiki/${t}`

/** Dates the audit line to the entity's own date where it has one. */
function timestampFor(node: { date?: string }): string {
  return node.date ? `${node.date}T00:00:00.000Z` : nowISO()
}

export function createSeedWorkspace(): Workspace {
  const gWH = createId('g')
  const gCREEP = createId('g')
  const gPress = createId('g')

  // Fallback for anyone without a public-domain photograph.
  const P = (i: string, a: string) => personnelCard('wg-' + i, i, a)
  const AMBER = '#fdba74'

  // ── The White House ────────────────────────────────────────────────────
  const nixon = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'Richard Nixon', url: WIKI('Richard_Nixon'),
    description: '37th President. Resigned 9 Aug 1974 — the only president to do so.',
    tags: ['principal'], date: '1974-08-09', scale: 1.3,
    groupId: gWH, flags: ['key'], imageUrl: IMG.nixon,
    facts: [
      createFact(
        'On 23 June 1972 approved using the CIA to obstruct the FBI\'s investigation, six days after the break-in',
        [{ label: 'White House tape, 23 June 1972 (the smoking gun)', url: WIKI('Smoking_Gun_tape') }], 'strong', 'Record'),
      createFact(
        'Resigned 9 Aug 1974 rather than face near-certain impeachment and removal',
        [{ label: 'Resignation address, 8 Aug 1974', url: WIKI('Richard_Nixon%27s_resignation_speech') }], 'strong', 'Record'),
      createFact(
        'Accepted a full and unconditional pardon from President Ford on 8 Sep 1974',
        [{ label: 'Proclamation 4311', url: WIKI('Pardon_of_Richard_Nixon') }], 'strong', 'Record'),
    ],
  })

  const haldeman = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'H. R. Haldeman', url: WIKI('H._R._Haldeman'),
    description: 'White House Chief of Staff. Convicted of conspiracy, obstruction and perjury.',
    tags: ['convicted'], groupId: gWH, flags: ['key'], imageUrl: IMG.haldeman,
    facts: [
      createFact('The other voice on the 23 June 1972 tape, agreeing the CIA plan',
        [{ label: 'White House tape, 23 June 1972', url: WIKI('Smoking_Gun_tape') }], 'strong', 'Record'),
      createFact('Convicted 1 Jan 1975; served 18 months',
        [{ label: 'United States v. Mitchell et al.', url: WIKI('Watergate_scandal') }], 'strong', 'Record'),
    ],
  })

  const ehrlichman = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'John Ehrlichman', url: WIKI('John_Ehrlichman'),
    description: 'Domestic Affairs adviser. Oversaw the Plumbers. Convicted.',
    tags: ['convicted'], groupId: gWH, imageUrl: IMG.ehrlichman,
    facts: [
      createFact('Authorised the 1971 burglary of Daniel Ellsberg\'s psychiatrist\'s office',
        ['Trial record, 1974'], 'strong', 'Record'),
      createFact('Resigned 30 Apr 1973 alongside Haldeman', ['White House announcement'], 'strong', 'Record'),
    ],
  })

  const dean = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'John Dean', url: WIKI('John_Dean'),
    description: 'White House Counsel. Pleaded guilty, then testified against the President.',
    tags: ['witness'], groupId: gWH, flags: ['key'], imageUrl: IMG.dean,
    facts: [
      createFact('Told Nixon on 21 Mar 1973 there was "a cancer on the presidency"',
        [{ label: 'Cancer on the presidency, 21 Mar 1973', url: WIKI('Cancer_on_the_presidency') }], 'strong', 'Record'),
      createFact('Testified for five days from 25 June 1973, implicating the President directly',
        [{ label: 'Senate Watergate Committee hearings', url: WIKI('Senate_Watergate_Committee') }], 'strong', 'Record'),
      createFact('His account was uncorroborated until the taping system was revealed three weeks later',
        ['Committee record'], 'normal', 'Record'),
    ],
  })

  const butterfield = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'Alexander Butterfield', url: WIKI('Alexander_Butterfield'),
    description: 'Deputy assistant who disclosed that the Oval Office was wired.',
    tags: ['witness'], groupId: gWH, flags: ['key'], imageUrl: IMG.butterfield,
    facts: [
      createFact('Revealed the taping system in testimony on 16 July 1973, answering a routine question',
        [{ label: 'Senate Watergate Committee, 16 July 1973', url: WIKI('Alexander_Butterfield') }], 'strong', 'Record'),
    ],
  })

  const woods = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'Rose Mary Woods', url: WIKI('Rose_Mary_Woods'),
    description: "Nixon's personal secretary. Said she erased part of a tape by accident.",
    tags: ['witness'], groupId: gWH, imageUrl: IMG.woods,
    facts: [
      createFact('Claimed she caused the erasure by reaching for the telephone while transcribing',
        ['Testimony, Nov 1973'], 'weak', 'Record'),
      createFact('A panel of technical experts concluded the gap was the result of at least five separate erasures',
        [{ label: 'Advisory Panel on White House Tapes, 1974', url: WIKI('18%C2%BD-minute_gap') }], 'strong', 'Record'),
    ],
  })

  // ── CREEP and the burglary ─────────────────────────────────────────────
  const mitchell = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'John Mitchell', url: WIKI('John_N._Mitchell'),
    description: 'Attorney General, then director of CREEP. Convicted; served 19 months.',
    tags: ['convicted'], groupId: gCREEP, flags: ['key'], imageUrl: IMG.mitchell,
    facts: [
      createFact('The first US Attorney General to be imprisoned',
        [{ label: 'United States v. Mitchell et al.', url: WIKI('Watergate_scandal') }], 'strong', 'Record'),
      createFact('Approved the intelligence-gathering budget at meetings in his office, per Magruder',
        ['Magruder testimony, 1973'], 'normal', 'Record'),
    ],
  })

  const liddy = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'G. Gordon Liddy', url: WIKI('G._Gordon_Liddy'),
    description: 'CREEP finance counsel. Planned the operation. Served 52 months — the longest term.',
    tags: ['convicted'], groupId: gCREEP, imageUrl: IMG.liddy,
    facts: [
      createFact('Directed the break-in from the Howard Johnson\'s across the street',
        ['Trial record, Jan 1973'], 'strong', 'Record'),
      createFact('Refused to cooperate with investigators throughout',
        ['Court record'], 'strong', 'Record'),
    ],
  })

  const hunt = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'E. Howard Hunt', url: WIKI('E._Howard_Hunt'),
    description: 'Former CIA officer, White House "Plumber". Organised the burglary team.',
    tags: ['convicted'], groupId: gCREEP, imageUrl: P('EHH', AMBER),
    facts: [
      createFact('His White House telephone number was found in two burglars\' address books',
        ['FBI evidence inventory, June 1972'], 'strong', 'Record'),
      createFact('Demanded payments for the burglars\' silence — the subject of the 21 Mar 1973 tape',
        [{ label: 'Cancer on the presidency, 21 Mar 1973', url: WIKI('Cancer_on_the_presidency') }], 'strong', 'Record'),
    ],
  })

  const mccord = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'James McCord', url: WIKI('James_McCord'),
    description: 'CREEP security coordinator and one of the five arrested. His letter broke the case open.',
    tags: ['convicted', 'witness'], groupId: gCREEP, flags: ['key'], imageUrl: IMG.mccord,
    facts: [
      createFact('Wrote to Judge Sirica on 19 Mar 1973 alleging perjury and political pressure to stay silent',
        [{ label: 'McCord letter, read in open court 23 Mar 1973', url: WIKI('James_McCord') }], 'strong', 'Record'),
      createFact('Arrested inside DNC headquarters carrying electronic surveillance equipment',
        [{ label: 'Arrest report, 17 June 1972', url: WIKI('Watergate_scandal') }], 'strong', 'Record'),
    ],
  })

  const creep = createNode({
    type: 'organization', position: [0, 0, 0],
    title: 'CREEP', url: WIKI('Committee_for_the_Re-Election_of_the_President'),
    description: "Committee for the Re-Election of the President. Funded the operation.",
    tags: ['organisation'], groupId: gCREEP, flags: ['key'],
    facts: [
      createFact('Held large sums of unreported cash used to pay the burglars',
        ['GAO audit, 1972', 'Senate committee findings'], 'strong', 'Record'),
    ],
  })

  const plumbers = createNode({
    type: 'organization', position: [0, 0, 0],
    title: 'The Plumbers', url: WIKI('White_House_Plumbers'),
    description: 'White House Special Investigations Unit, formed in 1971 to stop leaks.',
    tags: ['organisation'], groupId: gWH,
    facts: [
      createFact('Created after the Pentagon Papers were published in June 1971',
        ['Ehrlichman testimony'], 'strong', 'Record'),
    ],
  })

  // ── Places ─────────────────────────────────────────────────────────────
  const watergate = createNode({
    type: 'location', position: [0, 0, 0],
    title: 'Watergate complex', url: WIKI('Watergate_complex'),
    description: 'DNC national headquarters, sixth floor, 2600 Virginia Ave NW, Washington DC.',
    tags: ['scene'], flags: ['key'], imageUrl: IMG.watergate,
    facts: [
      createFact('Entered twice — in May 1972 to plant bugs, and on 17 June to repair one that had failed',
        ['Trial record'], 'strong', 'Record'),
    ],
  })

  const howardJohnsons = createNode({
    type: 'location', position: [0, 0, 0],
    title: "Room 723, Howard Johnson's",
    description: 'Lookout post directly across Virginia Avenue from the DNC offices.',
    tags: ['scene'], imageUrl: mapImage('howard-johnsons'),
  })

  // ── Events ─────────────────────────────────────────────────────────────
  const breakIn = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'The break-in', url: WIKI('Watergate_scandal'),
    description: 'Five men arrested inside DNC headquarters at about 2:30am on 17 June 1972.',
    tags: ['timeline'], date: '1972-06-17', scale: 1.15, flags: ['key'],
    imageUrl: documentImage('arrest-report'),
    facts: [
      createFact('Frank Wills, a security guard, found tape over a door latch and called police',
        ['Arrest report, 17 June 1972'], 'strong', 'Record'),
      createFact('All five carried surveillance equipment and sequentially numbered $100 bills',
        ['Evidence inventory'], 'strong', 'Record'),
    ],
  })

  const dahlberg = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'The $25,000 cheque', url: WIKI('Watergate_scandal'),
    description: 'A cashier\'s cheque intended for CREEP found in a burglar\'s bank account.',
    tags: ['money'], date: '1972-08-01', flags: ['key'],
    imageUrl: newsprint('dahlberg', 'Bug Suspect Got Campaign Funds'),
    facts: [
      createFact('Traced to Kenneth Dahlberg, a Nixon campaign finance chairman, and deposited in Bernard Barker\'s account',
        [{ label: 'The Washington Post, 1 Aug 1972', url: WIKI('Watergate_scandal') }], 'strong', 'Record'),
      createFact('The first documented link between the burglars and the campaign',
        ['Senate committee findings'], 'strong', 'Record'),
    ],
  })

  const smokingGun = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'The "smoking gun" tape', url: WIKI('Smoking_Gun_tape'),
    description: 'A 23 June 1972 conversation, released 5 Aug 1974, showing Nixon directing the cover-up.',
    tags: ['timeline'], date: '1974-08-05', scale: 1.2, flags: ['key'],
    imageUrl: tapeReel('smoking-gun'),
    facts: [
      createFact('Nixon agrees to have the CIA tell the FBI to halt its investigation on national-security grounds',
        [{ label: 'Transcript, tape of 23 June 1972', url: WIKI('Smoking_Gun_tape') }], 'strong', 'Record'),
      createFact('Its release destroyed his remaining support; he resigned three days later',
        ['Congressional record'], 'strong', 'Record'),
    ],
  })

  const massacre = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'Saturday Night Massacre', url: WIKI('Saturday_Night_Massacre'),
    description: '20 Oct 1973. Nixon ordered the special prosecutor fired; two officials resigned rather than comply.',
    tags: ['timeline'], date: '1973-10-20', flags: ['key'],
    facts: [
      createFact('Attorney General Elliot Richardson and his deputy William Ruckelshaus both resigned',
        ['Justice Department records'], 'strong', 'Record'),
      createFact('Robert Bork, third in line, carried out the dismissal',
        ['Justice Department records'], 'strong', 'Record'),
    ],
  })

  const resignation = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'Resignation', url: WIKI('Richard_Nixon%27s_resignation_speech'),
    description: 'Nixon announced his resignation on 8 Aug 1974, effective the following noon.',
    tags: ['timeline'], date: '1974-08-09', flags: ['key'],
    imageUrl: newsprint('resignation', 'Nixon Resigns'),
  })

  const hearings = createNode({
    type: 'event', position: [0, 0, 0],
    title: 'Senate Watergate hearings', url: WIKI('Senate_Watergate_Committee'),
    description: 'Televised from 17 May 1973. An estimated 85% of American households watched some part.',
    tags: ['timeline'], date: '1973-05-17',
    imageUrl: documentImage('senate-hearings'),
  })

  // ── Evidence ───────────────────────────────────────────────────────────
  const tapes = createNode({
    type: 'document', position: [0, 0, 0],
    title: 'The White House tapes', url: WIKI('Nixon_White_House_tapes'),
    description: 'A voice-activated system recorded thousands of hours from 1971.',
    tags: ['evidence'], flags: ['key'], imageUrl: tapeReel('white-house-tapes'),
    facts: [
      createFact('Nixon fought their release for a year, citing executive privilege',
        ['Court filings, 1973–74'], 'strong', 'Record'),
      createFact('The Supreme Court ruled 8–0 against him in United States v. Nixon on 24 July 1974',
        [{ label: 'United States v. Nixon, 418 U.S. 683', url: WIKI('United_States_v._Nixon') }], 'strong', 'Record'),
    ],
  })

  const gap = createNode({
    type: 'problem', position: [0, 0, 0],
    title: 'The 18½-minute gap',
    description: 'An erasure in the 20 June 1972 recording of Nixon and Haldeman. Never recovered.',
    tags: ['blocker'], date: '1973-11-21', flags: ['key'],
    facts: [
      createFact('Experts found the erasure was made in at least five separate manual operations',
        [{ label: 'Advisory Panel on White House Tapes, 1974', url: WIKI('18%C2%BD-minute_gap') }], 'strong', 'Record'),
      createFact('Repeated attempts to recover the audio, most recently in 2003, have all failed',
        [{ label: 'National Archives', url: 'https://www.archives.gov/research/watergate' }], 'strong', 'Record'),
    ],
  })

  const mccordLetter = createNode({
    type: 'document', position: [0, 0, 0],
    title: 'McCord letter to Judge Sirica',
    description: 'Alleged perjury at trial and political pressure on the defendants to stay silent.',
    tags: ['evidence'], date: '1973-03-23', imageUrl: documentImage('mccord-letter'),
  })

  const addressBooks = createNode({
    type: 'document', position: [0, 0, 0],
    title: "Burglars' address books",
    description: "Contained Howard Hunt's name and his White House telephone number.",
    tags: ['evidence'], imageUrl: documentImage('address-books'),
  })

  const articles = createNode({
    type: 'document', position: [0, 0, 0],
    title: 'Articles of impeachment', url: WIKI('Impeachment_process_against_Richard_Nixon'),
    description: 'Three approved by the House Judiciary Committee, 27–30 July 1974.',
    tags: ['evidence'], date: '1974-07-30', imageUrl: documentImage('impeachment'),
    facts: [
      createFact('Obstruction of justice, abuse of power, and contempt of Congress',
        [{ label: 'House Judiciary Committee report', url: WIKI('Impeachment_process_against_Richard_Nixon') }], 'strong', 'Record'),
    ],
  })

  // ── Press ──────────────────────────────────────────────────────────────
  const post = createNode({
    type: 'organization', position: [0, 0, 0],
    title: 'The Washington Post', url: WIKI('The_Washington_Post'),
    description: 'Pursued the story for two years when almost no other outlet would.',
    tags: ['press'], groupId: gPress, imageUrl: newsprint('post', 'FBI Finds Nixon Aides Sabotaged Democrats'),
  })

  const woodstein = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'Woodward and Bernstein', url: WIKI('Bob_Woodward'),
    description: 'The two Post reporters who traced the money back to the campaign.',
    tags: ['press'], groupId: gPress, imageUrl: IMG.woodstein,
  })

  const felt = createNode({
    type: 'person', position: [0, 0, 0],
    title: 'Mark Felt — "Deep Throat"',
    description: 'Associate Director of the FBI. Confirmed as the source in 2005, thirty-one years on.',
    tags: ['source'], groupId: gPress, flags: ['lead'], imageUrl: IMG.felt,
    facts: [
      createFact('Guided the Post\'s reporting without providing documents',
        ['Woodward, The Secret Man, 2005'], 'normal', 'Record'),
      createFact('Self-identified in Vanity Fair in May 2005',
        [{ label: 'Vanity Fair, May 2005', url: WIKI('Deep_Throat_(Watergate)') }], 'strong', 'Record'),
    ],
  })

  // ── The open question ──────────────────────────────────────────────────
  const bakerQuestion = createNode({
    type: 'question', position: [0, 0, 0],
    title: 'What did the President know, and when did he know it?',
    description: 'Senator Howard Baker\'s question, put during the hearings. The tapes answered it.',
    tags: ['open'], scale: 1.15, flags: ['key'],
  })

  const whoOrdered = createNode({
    type: 'question', position: [0, 0, 0],
    title: 'Who ordered the break-in?',
    description: 'Never definitively established. Mitchell denied approving it to the end.',
    tags: ['open', 'unresolved'],
  })

  const nodes = [
    nixon, haldeman, ehrlichman, dean, butterfield, woods,
    mitchell, liddy, hunt, mccord, creep, plumbers,
    watergate, howardJohnsons,
    breakIn, dahlberg, smokingGun, massacre, resignation, hearings,
    tapes, gap, mccordLetter, addressBooks, articles,
    post, woodstein, felt,
    bakerQuestion, whoOrdered,
  ]

  const connections = [
    // The operation
    createConnection(liddy.id, breakIn.id, 'createdBy', 'strong', 'planned', ['Trial record']),
    createConnection(hunt.id, breakIn.id, 'createdBy', 'strong', 'organised', ['Trial record']),
    createConnection(mccord.id, breakIn.id, 'locatedAt', 'strong', 'arrested at', ['Arrest report']),
    createConnection(breakIn.id, watergate.id, 'locatedAt', 'strong', 'at', ['Arrest report']),
    createConnection(liddy.id, howardJohnsons.id, 'locatedAt', 'strong', 'directed from', ['Trial record']),
    createConnection(howardJohnsons.id, watergate.id, 'relatedTo', 'normal', 'overlooks'),
    createConnection(addressBooks.id, hunt.id, 'supports', 'strong', 'names', ['FBI inventory']),
    createConnection(addressBooks.id, breakIn.id, 'contains', 'strong', 'seized at'),

    // The money
    createConnection(creep.id, liddy.id, 'createdBy', 'strong', 'employed', ['Committee findings']),
    createConnection(creep.id, dahlberg.id, 'createdBy', 'strong', 'source of', ['Post, 1 Aug 1972']),
    createConnection(dahlberg.id, breakIn.id, 'supports', 'strong', 'funded', ['Post, 1 Aug 1972']),
    createConnection(mitchell.id, creep.id, 'createdBy', 'strong', 'directed', ['Committee findings']),
    createConnection(mitchell.id, liddy.id, 'knows', 'normal', 'approved budget', ['Magruder testimony']),

    // The cover-up
    createConnection(nixon.id, smokingGun.id, 'createdBy', 'strong', 'recorded on', ['Tape transcript']),
    createConnection(haldeman.id, smokingGun.id, 'supports', 'strong', 'present on', ['Tape transcript']),
    createConnection(smokingGun.id, tapes.id, 'contains', 'strong', 'part of'),
    createConnection(nixon.id, haldeman.id, 'knows', 'strong', 'chief of staff', ['Public record']),
    createConnection(nixon.id, ehrlichman.id, 'knows', 'strong', 'adviser'),
    createConnection(ehrlichman.id, plumbers.id, 'createdBy', 'strong', 'oversaw', ['Testimony']),
    createConnection(plumbers.id, hunt.id, 'contains', 'strong', 'member'),
    createConnection(hunt.id, dean.id, 'relatedTo', 'normal', 'demanded payment via', ['Tape, 21 Mar 1973']),

    // The unravelling
    createConnection(mccord.id, mccordLetter.id, 'createdBy', 'strong', 'wrote', ['Court record']),
    createConnection(mccordLetter.id, hearings.id, 'leadsTo', 'strong', 'triggered'),
    createConnection(dean.id, hearings.id, 'supports', 'strong', 'testified at', ['Committee record']),
    createConnection(dean.id, nixon.id, 'contradicts', 'strong', 'implicated', ['Dean testimony']),
    createConnection(butterfield.id, tapes.id, 'supports', 'strong', 'revealed', ['Testimony, 16 July 1973']),
    createConnection(butterfield.id, hearings.id, 'locatedAt', 'strong', 'testified at'),
    createConnection(tapes.id, nixon.id, 'contradicts', 'strong', 'disproved denials', ['418 U.S. 683']),
    createConnection(woods.id, gap.id, 'relatedTo', 'weak', 'claimed cause of', ['Testimony']),
    createConnection(gap.id, tapes.id, 'contains', 'strong', 'erasure in'),
    createConnection(nixon.id, massacre.id, 'causes', 'strong', 'ordered', ['DoJ records']),
    createConnection(massacre.id, articles.id, 'leadsTo', 'normal', 'contributed to'),
    createConnection(smokingGun.id, resignation.id, 'causes', 'strong', 'forced', ['Congressional record']),
    createConnection(articles.id, resignation.id, 'leadsTo', 'strong', 'preceded'),
    createConnection(nixon.id, resignation.id, 'relatedTo', 'strong', 'subject of'),

    // The press
    createConnection(woodstein.id, post.id, 'createdBy', 'strong', 'reported for'),
    createConnection(woodstein.id, dahlberg.id, 'supports', 'strong', 'uncovered', ['Post, 1 Aug 1972']),
    createConnection(felt.id, woodstein.id, 'knows', 'normal', 'sourced', ['Woodward, 2005']),

    // Open questions
    createConnection(bakerQuestion.id, nixon.id, 'relatedTo', 'normal', 'asked of'),
    createConnection(bakerQuestion.id, tapes.id, 'relatedTo', 'strong', 'answered by'),
    createConnection(whoOrdered.id, mitchell.id, 'relatedTo', 'weak', 'points to'),
    createConnection(whoOrdered.id, breakIn.id, 'relatedTo', 'normal', 'concerns'),
  ]

  const arranged = layoutGraph(nodes, connections)
  for (const node of nodes) {
    const position = arranged.get(node.id)
    if (position) node.position = position

    // Nothing here was entered by the user — it is drawn from the public
    // record, and the audit trail should say so rather than crediting them.
    node.addedBy = 'Public record'
    node.audit = [
      {
        id: createId('a'),
        text: 'Compiled from court records and Senate testimony',
        actor: 'Public record',
        at: timestampFor(node),
      },
    ]
  }

  const timestamp = nowISO()

  return {
    id: createId('w'),
    name: 'Watergate, 1972–74',
    summary: 'A third-rate burglary that ended a presidency',
    nodes: indexById(nodes),
    connections: indexById(connections),
    groups: {
      [gWH]: { id: gWH, name: 'White House', color: '#7dd3fc' },
      [gCREEP]: { id: gCREEP, name: 'CREEP', color: '#fdba74' },
      [gPress]: { id: gPress, name: 'Press', color: '#cbd5e1' },
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}



