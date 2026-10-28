/** Profile facts shared by the app and the crawler layer (no Node APIs here; the browser imports it). */

export const P = {
  name: 'Haroon Ajmal',
  headline: 'Data Scientist & Product Builder · Data Analyst Intern at UNOPS (UN City, Copenhagen) · B.S. Data Science, UW–Madison · Co-founder, TechRealm',
  summary:
    'Data scientist who builds forecasting and ML systems end to end, from SQL and feature engineering to deployed dashboards. At UNOPS I built a procurement early-warning system covering 180+ country offices. I co-founded TechRealm in 2021 and have shipped 8+ AI products there. Open to 2027 new-grad roles and internships in data science, ML engineering, analytics and AI product.',
  location: 'Copenhagen, Denmark',
  also: ['Madison, WI, USA', 'Lahore, Pakistan'],
  email: 'hajmal@wisc.edu',
  links: {
    linkedin: 'https://www.linkedin.com/in/harooon-ajmal',
    github: 'https://github.com/oyehroonn',
    techrealm: 'https://techrealm.online',
  },
  seeking: {
    roles: ['Data Scientist', 'Machine Learning Engineer', 'Data Analyst', 'AI Product Manager', 'Forecasting / Applied ML'],
    when: 'Graduating May 2027. Open to summer 2027 internships and 2027 full-time roles.',
    where: ['Copenhagen / Denmark', 'EU', 'United States', 'Remote'],
  },
  skills: {
    'Machine learning': ['Gradient boosting (XGBoost, LightGBM)', 'scikit-learn', 'PyTorch', 'TensorFlow', 'Time-series forecasting', 'Transfer learning (DenseNet121, Xception)', 'Grad-CAM', 'Hyperparameter tuning', 'Cross-validation', 'Feature engineering'],
    Statistics: ['Regression', 'Experimental design', 'A/B testing', 'Survival / right-censoring', "Duan's smearing estimator", 'Probability'],
    'Data & engineering': ['SQL (PostgreSQL, MySQL, BigQuery)', 'Python (pandas, NumPy)', 'ETL pipelines', 'Data validation', 'Playwright / Selenium / BeautifulSoup', 'Docker', 'Git', 'Google Cloud Platform'],
    'BI & product': ['Looker Studio', 'Tableau', 'Power BI', 'Salesforce', 'Dashboard design', 'Product roadmaps', 'Go-to-market'],
    Languages: ['Python', 'SQL', 'R', 'TypeScript / JavaScript', 'Java'],
  } as Record<string, string[]>,
  work: [
    {
      role: 'Data Analyst Intern',
      org: 'UNOPS Procurement Group',
      orgUrl: 'https://www.unops.org',
      place: 'UN City, Copenhagen, Denmark',
      start: '2026-06',
      end: '',
      points: [
        'Built a procurement early-warning system for 180+ country offices: 7 gradient-boosted regressors over 50K+ rows of tender data forecast stage-wise duration and schedule drift, flagging 70% of at-risk tenders two stages early (20-day average lead time).',
        'Fixed right-censoring in open tenders, designed splits around observed duration distributions, and corrected log-target retransformation bias with Duan’s smearing estimator, raising held-out accuracy by 20%.',
        'Built a competitive-award classifier from peer-benchmark features so supplier capacity-building starts 40% earlier in the cycle.',
        'Co-authored the CY2025 Enhancing Procurement of Medicines report (Looker Studio), which informed a revised supplier-performance policy.',
      ],
    },
    {
      role: 'Strategic Growth Intern',
      org: 'Levy Consulting',
      place: 'Barcelona, Spain',
      start: '2026-01',
      end: '2026-04',
      points: ['Built a 350–400 organisation prospect dataset and a sponsor-tier scoring model that turned qualitative fit into a repeatable ranking for outreach.'],
    },
    {
      role: 'Sales Operations & Analytics Intern',
      org: 'Nestosh',
      place: 'Chicago, IL',
      start: '2024-06',
      end: '2024-08',
      points: ['Owned the Salesforce analytics pipeline behind 25+ stakeholder presentations; automations for 100+ users cut manual processing 40% and entry errors 25%.'],
    },
    {
      role: 'Co-Founder',
      org: 'TechRealm',
      orgUrl: 'https://techrealm.online',
      place: 'Madison, WI',
      start: '2021-09',
      end: '',
      points: [
        'Led product strategy and architecture across 8+ AI software products with a 10-person team.',
        'Built a lead scraping, enrichment and scoring pipeline (Python, Playwright, PostgreSQL) with 80%+ conversion and 30% lower acquisition cost.',
        'Shipped LogicPacks (AI-native modular code generation marketplace) and RealmAI (voice-agent automation for healthcare operations).',
      ],
    },
  ],
  education: [
    {
      school: 'University of Wisconsin–Madison',
      url: 'https://www.wisc.edu',
      degree: 'B.S. Data Science, Minor in Business; Consulting certificate',
      start: '2023-08',
      end: '2027-05',
      notes: "GPA 3.71. Dean's List Spring 2024, Fall 2024, Spring 2025. Founder & Social Chair, Desi Student Association (300+ members); Finance Chair, State Street Eats (600+ members); DoData.",
    },
    {
      school: 'Barcelona Business & Culture Program',
      degree: 'Study abroad: strategic management, organisational behaviour, international HRM, startup creation',
      start: '2026-01',
      end: '2026-04',
      notes: 'Attended MWC and Talent Arena 2026 workshops (NVIDIA × VIAVI AI-RAN, Qualcomm on-device AI).',
    },
    {
      school: 'Lahore Grammar School (JT Senior Boys)',
      degree: 'Cambridge A Levels (Mathematics, Further Mathematics, Computer Science, Physics, Chemistry); O Levels: 10 A*',
      start: '2018',
      end: '2023',
      notes: 'School Prefect, Volleyball Captain, Music Society President. Winning team, Parakration robot sumo.',
    },
  ],
  projects: [
    {
      name: 'Brain Tumor Detection: Multimodal LLMs vs. CNNs',
      url: 'https://github.com/oyehroonn/Brain-Tumour-Detection-Using-ML',
      text: 'Found train–test leakage affecting 69.6% of a 7K-image MRI benchmark, rebuilt the split to 0% leakage, and trained DenseNet121 / Xception to 95.86% accuracy (0.96 macro-F1), verified with Grad-CAM. Benchmarked zero-shot multimodal LLMs against it: a 30%+ gap.',
      tags: ['Computer vision', 'PyTorch / TensorFlow', 'Evaluation'],
    },
    {
      name: 'UNOPS procurement early-warning system',
      text: 'Stage-wise duration forecasting with rolling re-forecasts for 180+ country offices.',
      tags: ['Forecasting', 'Gradient boosting', 'SQL'],
    },
  ],
}

/** Job titles this profile genuinely fits, as recruiters and UN / EU / US job boards write them. Shown visibly on the site. */
export const ROLES = {
  'Data & analytics': ['Data Analyst', 'Junior Data Analyst', 'Data Analytics Officer', 'Data Reporting Officer', 'Reporting Analyst', 'Business Intelligence (BI) Analyst', 'Business Analyst', 'Insights Analyst', 'Analytics Engineer (entry level)'],
  'Data science & ML': ['Data Scientist', 'Junior Data Scientist', 'Data Science Intern', 'Machine Learning Engineer (entry level)', 'Applied ML / AI Engineer', 'Forecasting Analyst', 'Decision Scientist'],
  'Procurement, supply & ops': ['Procurement Data Analyst', 'Procurement Analyst', 'Supply Chain Analyst', 'Operations Analyst', 'Sales Analyst', 'Sales Operations Analyst', 'Revenue Operations (RevOps) Analyst'],
  'Product & strategy': ['AI Product Manager (associate)', 'Product Analyst', 'Strategy & Growth Analyst', 'Technical Founder / Founding Engineer'],
  'UN & international development': ['Data Analyst (UN)', 'Information Management Officer', 'Data Management Associate', 'Programme Data Analyst', 'UN Junior Professional / Young Professional (data)'],
}

/** Tools with evidence behind them: the résumé or a public repo. Nothing listed that an agent can't verify. */
export const STACK = {
  'Core': ['Python', 'SQL', 'PostgreSQL', 'BigQuery', 'MySQL', 'R', 'TypeScript', 'Java'],
  'ML & stats': ['XGBoost', 'LightGBM', 'scikit-learn', 'PyTorch', 'TensorFlow / Keras', 'Time-series forecasting', 'Gradient boosting', 'Survival / censoring', 'Grad-CAM', 'Transfer learning'],
  'LLMs & agents': ['RAG pipelines', 'Vector search', 'Claude / LLM tool-use agents', 'Multimodal LLM evaluation', 'Hugging Face', 'Groq'],
  'Data engineering': ['ETL', 'pandas', 'NumPy', 'FastAPI', 'Playwright', 'Selenium', 'BeautifulSoup', 'SQLite', 'Docker', 'Google Cloud Platform', 'Git'],
  'BI': ['Looker Studio', 'Tableau', 'Power BI', 'Salesforce', 'Excel'],
  'Apps & 3D': ['React', 'Next.js', 'Vite', 'Three.js', 'Swift / ARKit', 'Gaussian splatting'],
}
