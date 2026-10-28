/** The five UN City clips. Captions, hashes and transcripts are placeholders to judge the formats with. */
export type ClipT = {
  id: string
  src: string
  poster: string
  dur: number
  land?: boolean
  date: string
  time: string
  title: string
  place: string
  hash: string
  msg: string
  stage: string
  lines: { t: number; text: string }[]
}

const c = (id: string) => ({ src: `/lab/clips/${id}.mp4`, poster: `/lab/clips/${id}.jpg` })

export const CLIPS: ClipT[] = [
  {
    id: 'arrival',
    ...c('arrival'),
    dur: 11.4,
    date: '2026-07-21',
    time: '08:52',
    title: 'Arrival',
    place: 'Marmorvej, Nordhavn',
    hash: 'a3f9c1e',
    msg: 'chore: commute → UN City',
    stage: 'Arrive',
    lines: [
      { t: 0, text: 'Boardwalk, 08:52. Every morning starts on these planks.' },
      { t: 2.8, text: 'UN City: eight wings, one building, eleven UN agencies.' },
      { t: 5.6, text: 'The harbour side, where the water tells you the wind before the forecast does.' },
      { t: 8.6, text: 'Badge in. Coffee. Open the model logs.' },
    ],
  },
  {
    id: 'stairs',
    ...c('stairs'),
    dur: 11.6,
    date: '2026-07-14',
    time: '09:05',
    title: 'The stairs',
    place: 'UN City atrium',
    hash: '5d02b7a',
    msg: 'refactor: take the stairs, not the lift',
    stage: 'Build',
    lines: [
      { t: 0, text: 'The staircase everyone photographs on their first day.' },
      { t: 3.2, text: 'Oak, glass, and a lot of daylight. Danish design takes light seriously.' },
      { t: 6.8, text: 'Up to Procurement Group.' },
      { t: 9.4, text: 'Good for thinking through a feature before writing it.' },
    ],
  },
  {
    id: 'desk',
    ...c('desk'),
    dur: 4.4,
    date: '2026-07-28',
    time: '11:40',
    title: 'Desk',
    place: 'Procurement Group',
    hash: 'e81c4f0',
    msg: 'wip: stage-wise duration model, eval run',
    stage: 'Review',
    lines: [
      { t: 0, text: 'Two screens: model evaluation on one, tender data on the other (blurred here).' },
      { t: 2.6, text: 'And a window onto the harbour for when a metric won’t move.' },
    ],
  },
  {
    id: 'atrium',
    ...c('atrium'),
    dur: 11.6,
    date: '2026-10-21',
    time: '14:00',
    title: 'Town hall',
    place: 'UN City atrium',
    hash: '9b4e2d1',
    msg: 'feat: whole building in one room',
    stage: 'Ship',
    lines: [
      { t: 0, text: 'Every balcony full. The atrium turns into an auditorium.' },
      { t: 3.4, text: 'Under the emblem, the agencies line up on the same stage.' },
      { t: 7, text: 'Moments like this are why procurement data matters: it’s how the work gets delivered.' },
    ],
  },
  {
    id: 'people',
    ...c('people'),
    dur: 12.9,
    land: true,
    date: '2026-10-23',
    time: '17:30',
    title: 'The team',
    place: 'UN City, after hours',
    hash: '04c7aa8',
    msg: 'merge: colleagues/evening into main',
    stage: 'Celebrate',
    lines: [
      { t: 0, text: 'After hours with colleagues from all over the world.' },
      { t: 4.2, text: 'Half the best ideas of the internship happened here, not in meetings.' },
      { t: 8.6, text: 'Copenhagen tip: the evening light lasts forever in summer.' },
    ],
  },
]

export const fmt = (t: number) => {
  const s = Math.max(0, t)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`
}
