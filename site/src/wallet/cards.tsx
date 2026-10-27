import type { ReactNode } from 'react'

export type JourneyCard = {
  id: string
  when: string
  place: string
  theme: string
  label: string
  /** front of the card: wordmark row, title, subtitle */
  mark: ReactNode
  title: string
  sub: string
  /** back of the card */
  back: { heading: string; rows?: [string, string][]; bullets?: string[]; extra?: { heading: string; bullets: string[] } }
  confirm?: string
}

const TR = (
  <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
    <defs>
      <linearGradient id="trg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4e77fd" />
        <stop offset="1" stopColor="#2e54d6" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="url(#trg)" />
    <text x="32" y="33" fill="#fff" fontFamily="Manrope, system-ui" fontSize="28" fontWeight="800" textAnchor="middle" dominantBaseline="central" letterSpacing="-1">
      TR
    </text>
  </svg>
)

export const CARDS: JourneyCard[] = [
  {
    id: 'lgs-o',
    when: '2018–21',
    place: 'Lahore',
    theme: 'lgs',
    label: 'School',
    mark: (
      <>
        <b className="wm serif">LGS</b>
        <span>Johar Town · Senior Boys</span>
      </>
    ),
    title: 'Cambridge O Levels',
    sub: '10 subjects · 10 A*',
    back: {
      heading: 'Lahore Grammar School, JT Senior Boys',
      rows: [
        ['Mathematics', 'A*'],
        ['Additional Mathematics', 'A*'],
        ['Physics', 'A*'],
        ['Chemistry', 'A*'],
        ['Biology', 'A*'],
        ['Computer Science', 'A*'],
        ['English Language', 'A*'],
        ['Urdu Language', 'A*'],
        ['Pakistan Studies', 'A*'],
        ['Islamiyat', 'A*'],
      ],
      extra: { heading: 'Beyond class', bullets: ['Student Council · School Prefect', 'Volleyball · Captain, Team A', 'LGS Music Society · President and lead vocalist'] },
    },
  },
  {
    id: 'parakration',
    when: 'School',
    place: 'Lahore',
    theme: 'sumo',
    label: 'Robotics',
    mark: (
      <>
        <b className="wm">PARAKRATION</b>
        <span>Robot Sumo</span>
      </>
    ),
    title: 'Winning team',
    sub: 'Robotic sumo battle · Lahore',
    back: {
      heading: 'Parakration · robot sumo',
      bullets: ['Built and drove a sumo robot with the team: chassis, motors, and the sensors that find the ring edge.', 'Won the robotic sumo battle. Two robots, one ring, first one out loses.'],
    },
    confirm: 'Year and your role on the team',
  },
  {
    id: 'lgs-a',
    when: '2021–23',
    place: 'Lahore',
    theme: 'lgs dark',
    label: 'School',
    mark: (
      <>
        <b className="wm serif">LGS</b>
        <span>Johar Town · Senior Boys</span>
      </>
    ),
    title: 'Cambridge A Levels',
    sub: '4 at A/A* · 1 C',
    back: {
      heading: 'Advanced Level transcript',
      rows: [
        ['Mathematics', 'A/A*'],
        ['Further Mathematics', 'A/A*'],
        ['Computer Science', 'A/A*'],
        ['Physics', 'A/A*'],
        ['Chemistry', 'C'],
      ],
      extra: { heading: 'Meanwhile', bullets: ['Co-founded TechRealm in September 2021, in the first term of A Levels.'] },
    },
    confirm: 'Which of the four are A* and which are A',
  },
  {
    id: 'techrealm',
    when: '2021–now',
    place: 'Madison',
    theme: 'tr',
    label: 'Founder',
    mark: (
      <>
        {TR}
        <b className="wm">TechRealm</b>
      </>
    ),
    title: 'Co-Founder',
    sub: '8+ AI products · 10-person team',
    back: {
      heading: 'TechRealm · co-founder since Sep 2021',
      bullets: [
        'Product strategy, roadmap and system architecture across 8+ AI products, leading a ten-person team of developers, designers and BD associates.',
        'Built an automated RevOps lead pipeline (Python, Playwright/BS4, PostgreSQL) that scores and routes inbound leads: 80%+ conversion, acquisition cost down 30%.',
        'Shipped LogicPacks, an AI-native platform for modular code generation, and RealmAI, voice-agent automation for healthcare operations.',
      ],
    },
  },
  {
    id: 'uw',
    when: '2023–27',
    place: 'Madison, WI',
    theme: 'uw',
    label: 'University',
    mark: (
      <>
        <b className="wm">W</b>
        <span>University of Wisconsin–Madison</span>
      </>
    ),
    title: 'B.S. Data Science',
    sub: 'Minor in Business · Consulting certificate',
    back: {
      heading: 'UW–Madison · GPA 3.71',
      rows: [
        ["Dean's List", 'Spring 2024'],
        ["Dean's List", 'Fall 2024'],
        ["Dean's List", 'Spring 2025'],
      ],
      extra: { heading: 'Coursework', bullets: ['Statistical Modeling & Regression', 'Machine Learning', 'Database Systems (SQL)', 'Probability', 'Experimental Design', 'Data Visualization'] },
    },
  },
  {
    id: 'campus',
    when: '2023–',
    place: 'UW–Madison',
    theme: 'dsa',
    label: 'Campus',
    mark: (
      <>
        <b className="wm">DSA</b>
        <span>Desi Student Association</span>
      </>
    ),
    title: 'Founder & Social Chair',
    sub: 'Grew it to 300+ members',
    back: {
      heading: 'Campus life at UW–Madison',
      bullets: [
        'Desi Student Association: founded and expanded it to 300+ members, bringing several South Asian cultures and nationalities together under one roof, one event at a time.',
        'State Street Eats: Finance Chair of a 600+ member organisation.',
        'DoData Club: member of UW’s data science club.',
      ],
    },
  },
  {
    id: 'nestosh',
    when: 'Summer 2024',
    place: 'Chicago, IL',
    theme: 'nestosh',
    label: 'Internship',
    mark: (
      <>
        <b className="wm">Nestosh</b>
        <span>Chicago</span>
      </>
    ),
    title: 'Sales Ops & Analytics Intern',
    sub: 'Jun – Aug 2024',
    back: {
      heading: 'Nestosh · Sales Operations & Analytics',
      bullets: [
        'Owned the Salesforce sales analytics pipeline: lead and opportunity data turned into recurring reporting behind 25+ stakeholder presentations.',
        'Built Process Builder automations for 100+ users and enforced data validation: 40% less manual processing, 25% fewer data-entry errors.',
      ],
    },
  },
  {
    id: 'bcn',
    when: 'Spring 2026',
    place: 'Barcelona',
    theme: 'bcn',
    label: 'Study abroad',
    mark: (
      <>
        <b className="wm">BCN</b>
        <span>Business & Culture Program</span>
      </>
    ),
    title: 'Barcelona semester',
    sub: 'GPA 3.75',
    back: {
      heading: 'Coursework · Spring 2026',
      rows: [
        ['Strategic Management', 'A'],
        ['Organizational Behaviour', 'AB'],
        ['Leading Organizations', 'A'],
        ['International HRM', 'A'],
        ['Startup Creation', 'A'],
        ['Field Trips', 'A'],
        ['Spanish 101', 'A'],
      ],
      extra: {
        heading: 'Also in Barcelona',
        bullets: ['MWC Barcelona 2026 (Mobile World Congress)', 'Talent Arena: NVIDIA × VIAVI AI-RAN workshop, setting up a 6G RAN with AI agents', 'Talent Arena: Qualcomm workshop on on-device AI, quantizing and deploying an image-detection model'],
      },
    },
    confirm: 'GPA (3.75 is the placeholder you gave) and the exact Qualcomm workshop title',
  },
  {
    id: 'levy',
    when: 'Jan – Apr 2026',
    place: 'Barcelona',
    theme: 'levy',
    label: 'Internship',
    mark: (
      <>
        <b className="wm serif">Levy</b>
        <span>Consulting</span>
      </>
    ),
    title: 'Strategic Growth Intern',
    sub: 'Barcelona',
    back: {
      heading: 'Levy Consulting · Strategic Growth',
      bullets: [
        'Built and standardised a prospect dataset of 350–400 target organisations, normalising firmographic fields for partner segmentation across tiers.',
        'Designed a sponsor-tier scoring framework that turned qualitative fit judgments into a repeatable ranked model, prioritising outreach and improving GTM pipeline visibility.',
      ],
    },
  },
  {
    id: 'unops',
    when: 'Jun 2026–now',
    place: 'Copenhagen',
    theme: 'un',
    label: 'Now',
    mark: (
      <>
        <span className="bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <b className="wm">UNOPS</b>
      </>
    ),
    title: 'Data Analyst Intern',
    sub: 'Procurement Group · UN City',
    back: {
      heading: 'UNOPS Procurement Group · Copenhagen',
      bullets: [
        'Built a procurement early-warning system for 180+ country offices: 7 gradient-boosted models over 50K+ tender rows forecast stage durations and schedule drift, flagging 70% of at-risk tenders two stages early (20-day average lead time).',
        'Fixed right-censoring in open tenders and corrected skewed targets with a log transform and Duan’s smearing estimator: held-out accuracy up 20%.',
        'Built a competitive-award classifier from peer-benchmark features, so supplier capacity-building starts 40% earlier.',
        'Co-authored the CY2025 Enhancing Procurement of Medicines report in Looker Studio, which fed the revised supplier-performance policy.',
      ],
    },
  },
]
