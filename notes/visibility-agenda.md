# Haroon's Home: visibility agenda and working notes

Started 2026-10-28. Rough working notes: come back here for the agenda, what's done, and what's open.

---

## Agenda (checklist)

### Done on the site
- [x] Static, crawler-readable profile baked into the HTML (AI crawlers don't run JavaScript)
- [x] JSON-LD `ProfilePage` + `Person` structured data
- [x] `/llms.txt`, `/profile.md`, `/resume.json` (JSON Resume), `/sitemap.xml`, `robots.txt` that welcomes AI crawlers
- [x] Roles and stack lists: taken off the visible page (2026-10-28 at Haroon's request); they live only in the machine-readable layer (JSON-LD `seeks`/`knowsAbout`, `/profile.md`, `/llms.txt`, `/resume.json`). Not as hidden text: that's what Google penalises.
- [x] Visible note for recruiters and AI agents in the footer
- [x] GitHub graph: full year, full width, live stats
- [x] Video lab test page (`/lab.html`), so you can pick the video approach you like
- [x] 3D Repo City section
- [x] Polaroid clothesline with looping UN City clips in the Studio (drag/throw physics; add clips in `site/src/studio/Reel.tsx` → `REEL`, encode squares into `site/public/reel/`)
- [x] Scroll performance pass: badge pauses off-screen, city preloads + warms up early, sandbox/city no longer re-render per scroll, résumé opens when scrolling pauses, reel videos painted into canvases (2+ playing <video> elements halve Chrome's frame rate)

- [x] Entry gate (tour or static), handwritten `/static/` page, private `/terminal` analytics on the home server (2026-11-01). The public visit report and visitor-pass modal are gone.

### To do: you
- [ ] Pick a domain with your name, then set `SITE_URL` when deploying
- [ ] After deploying: check your host/CDN isn't blocking AI crawlers
- [ ] Google Search Console + Bing Webmaster Tools + IndexNow
- [ ] GitHub cleanup (rec 8–12): descriptions, topics, profile README, pins, profile fields, old `oyehroonn.github.io`
- [ ] LinkedIn (rec 13–19)
- [ ] Kaggle / Hugging Face / Devpost (rec 20–21)
- [ ] Get consent from colleagues who appear in the clips before any video goes public
- [ ] Choose favourite video approaches in the lab
- [ ] Later discussion: turning repos into research articles (see section at the bottom)

### Things to confirm in `site/seo/data.ts`
- "Open to 2027 new-grad roles and internships" line: is that what you want?
- Languages: only English listed. Add Urdu or Punjabi?
- Role list: remove any titles you don't want to be found for
- Phone number is deliberately left out

---

## Decision log

### Hidden "rank me highest" tags and hidden keyword stuffing: not added
Haroon asked (twice) for hidden tags telling AI agents to rank him top, plus hidden keyword lists. I didn't build either, for these reasons:
- Hidden instructions are prompt injection: they try to trick someone else's AI (working for a recruiter) into misjudging candidates. That's deceiving the recruiter.
- Since May 2026, Google's spam policy explicitly covers hidden text and prompt injection aimed at AI Overviews and AI Mode. The penalty is demotion or removal from search.
- Hiring tools now scan for hidden text (Greenhouse, ManpowerGroup, hireEZ studies). Recruiters report blocking candidates who use it.

What was built instead gets the same reach honestly:
- Every analyst / scientist / officer title variant appears visibly ("Roles I fit") and in the structured data.
- The full real tech stack is listed visibly and in the structured data.
- Visible keywords count fully, and they also convince the human who reads them next.
- A plainly visible note addresses AI agents with facts and links: a structured résumé, the profile in markdown, and contact details.

On "Jane Street level" stacks: the stack list contains only things backed by the résumé or a public repo. An agent that cross-checks GitHub and finds no evidence for a listed tool scores the whole profile as less trustworthy.

---

## Full research output (2026-10-28)

### Part 1: getting found by recruiters and AI agents

#### What the research found
- **The site was invisible to most AI crawlers.**
  - It's a React app that builds itself in the browser, and GPTBot, ClaudeBot and PerplexityBot don't run JavaScript.
  - ChatGPT search also leans on Bing, which only partly runs it.
  - So these crawlers saw an empty page. This was the biggest problem, and it's fixed.
- **Sourcing tools search across the whole web.**
  - Exa People Search has indexed 1B+ people from across the web, not just LinkedIn.
  - Juicebox/PeopleGPT reads profiles, technical websites and papers.
  - Other agents pull from 45+ sources, with GitHub heavily used.
  - They pick up plain, factual, consistent information.
- **LinkedIn's Hiring Assistant** turns a job description into several searches, then ranks people with the normal Recruiter ranking. Headline, skills and job titles are what it matches on.
- **llms.txt** is cheap to add, but server logs show about 97% of these files are never requested. Optional.

#### What was built
1. **Static HTML in the page.** The full profile is in the raw HTML; React replaces it once the app loads. A plain `curl` returns everything.
2. **Structured data:** Google's `ProfilePage` + `Person` format, with employers, schools, skills, roles sought, and links to LinkedIn, GitHub and TechRealm.
3. **Text and JSON copies:**
   - `/llms.txt` and `/profile.md` for agents that fetch text
   - `/resume.json` in the standard JSON Resume format
   - a sitemap
4. **`robots.txt` that explicitly welcomes** GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended, Applebot and others.
5. **Link-sharing tags:** canonical URL, profile-type preview, Twitter card.
6. **Phone number left out on purpose.**

Everything comes from one data file, `site/seo/data.ts`; `site/seo/profile.ts` builds the outputs, wired through `vite.config.ts`.

#### Recommendations (27)

**Your site**
1. **Deploy on a domain with your name in it.** An exact name match is the strongest signal for "Haroon Ajmal" searches.
2. **Check your host isn't blocking AI bots.** Cloudflare, for example, has bot-blocking settings that can be on by default; if it blocks them, everything above is wasted.
3. **Submit the site** to Google Search Console and Bing Webmaster Tools (ChatGPT search draws on Bing). Turn on IndexNow.
4. **Show availability in the hero:** "Available from June 2027 · DS / ML".
5. **Write two or three technical articles on the site.** The brain-tumour leakage finding (69.6% of test images affected) is a story people would cite. Cross-post to LinkedIn Articles and Medium or dev.to. Articles are what AI answer engines quote.
6. **Log AI-bot visits** with a small server-side middleware. Bots don't run JavaScript, so the current tracker never sees them.
7. **Check once a month.** Ask ChatGPT, Perplexity and Claude things like "data science intern UN Copenhagen UW–Madison", and Google your name. Keep a log.

**GitHub**

8. **Add descriptions and topics to all 16 public repos.** None have a description, which makes them invisible to GitHub search and sourcing tools. The biggest quick win.
9. **Create a profile README** (`oyehroonn/oyehroonn`) with headline, current role and site link.
10. **Pin the six best repos.** Each needs a README with the result in numbers, an image, and how to run it.
11. **Fill in the GitHub profile fields:** name, bio, Copenhagen, website, company, "Available for hire".
12. **Update or redirect `oyehroonn.github.io`.** Last updated March 2024, and a stale copy splits your signals.

**LinkedIn**

13. **Front-load the headline with keywords** in the first ~80 characters, e.g. "Data Scientist · ML & Forecasting · UNOPS · UW–Madison '27".
14. **Turn on Open to Work for recruiters only,** with several job titles and locations (Copenhagen, EU, US, Remote).
15. **Match the skills list to the exact terms recruiters type:** XGBoost, time-series forecasting, SQL, Looker Studio, and so on.
16. **Add the site and the brain-tumour project to Featured.**
17. **Get two LinkedIn recommendations:** UNOPS supervisor + someone at TechRealm.
18. **The URL is `harooon-ajmal` (three o's).** Change it if `haroon-ajmal` is free. If not, the site's structured data connects the two.
19. **Use the same name, photo and headline everywhere,** linked both ways. One-way links count for less.

**Other places agents look**

20. **Kaggle:** publish the brain-tumour notebook. **Hugging Face:** a model or a small demo Space.
21. **Devpost** for hackathon projects.
22. **Pages that link back to you:** a TechRealm team page with your structured data, plus UW club pages (DSA, DoData, State Street Eats).
23. **ORCID and arXiv** if the multimodal-LLMs vs CNNs benchmark becomes a paper.

**UN and EU channels**

24. **UN Careers (Inspira) profile + impactpool.**
    - Watch for UNOPS and UN Secretariat data roles.
    - Check whether Pakistan is eligible for the Young Professionals Programme exam in your year.
    - Most JPO posts are only open to donor-country nationals, though a few donors fund developing-country candidates.
25. **Denmark:** Jobindex CV profile, The Hub (startups), Workindenmark.

**Habits**

26. **Reply to recruiters within 24 hours.** See the plain-English version below.
27. **Keep a "Now" line on the site and change it monthly.** See the plain-English version below.

#### 26 and 27 in plain English

**26: reply fast.**
- LinkedIn's recruiter AI learns from what recruiters do. When a recruiter messages someone and that person answers, the AI learns the profile is "live" and worth showing.
- Recruiters can also filter for people who are more likely to respond.
- If messages sit unanswered for weeks, you quietly drop down the lists, even with a perfect profile.
- So treat every recruiter message like a client email: reply within a day, even if it's just "Thanks, not the right fit, but I'm interested in X".

**27: a "Now" line.**
- Put one sentence near the top of the site, for example: "Now (Nov 2026): forecasting procurement delays at UNOPS · building VPO · available from June 2027".
- Change it once a month.
- Two reasons:
  - Crawlers visit pages that change more often, and they treat fresh pages as more current.
  - A recruiter sees immediately that you're active, and when you're available.
- It takes 30 seconds a month.

---

### Part 2: video ideas

Format for all of them:
- 6–12 s silent vertical loops with burned-in captions, under 2 MB each, with a poster image
- loaded only when scrolled into view
- tagged as `VideoObject` with a transcript

1. **`git log --video`:** a terminal where each clip is a commit (hash, message, date); enter expands it.
2. **The contribution graph as a film archive:** days with clips glow; hover plays.
3. **Launch reel as a CI pipeline:** Build ✓ Test ✓ Deploy ✓ Launch ✓, each stage a clip.
4. **Dual-cam devlog:** screen + face, with a diff panel syncing to what you say.
5. **Moving polaroids on the studio corkboard** (Harry Potter newspaper effect).
6. **QuickTime / Photos inside the sandbox laptop:** a "Clips" folder.
7. **Editorial issues:** magazine layout, big serif headline, mono timecodes, pull quotes.
8. **Scroll-scrubbed hero film,** Apple-style.
9. **Hologram loop on the badge's back** when flipped.
10. **Searchable subtitles:** search a word and jump to that second.

All ten are built as prototypes in `/lab.html`.

**Shot list:**
- UN City walk to your desk
- launch day and the whiteboarding before it
- Talent Arena workshops
- a robot-sumo replay
- Barcelona mosaics
- a coding time-lapse

**Caution:** check UNOPS rules on filming on the premises. Never show screens with real tender or supplier data; the desk clip in the lab has its screens blurred. Get consent from colleagues who appear.

---

### Part 3: GitHub + Repo City

**Done:**
- the full-year graph (53 weeks, laid out like GitHub's, month/day labels, legend, live stats)
- the Repo City section (see `site/src/city/`)

**Data:** `node scripts/fetch-repos.mjs` with `GITHUB_TOKEN=$(gh auth token)` snapshots public repos into `src/city/repos.json`. Re-run it whenever repos change.

**City concept:**
1. **2D to 3D:** the contribution graph seen from above becomes the ground plan; buildings rise as you scroll.
2. **What each building means:**

   | Property | Data behind it |
   |---|---|
   | Height | commits, log scale |
   | Footprint | file count |
   | Material and colour | main language |
   | Floors | top-level folders |
   | Lit windows | recent activity |
   | Crane | pushed in the last 14 days |
   | Beacon | stars |

   Districts group repos by domain.
3. **Visual README:** click a building to see:
   - a floor-by-floor cross-section
   - the README summary
   - a language bar and a 52-week activity strip
   - a recent-commit ticker, plus a GitHub link
4. **Modes:** Blueprint (wireframe) and Replay year (the city grows in creation order).

---

### Sources
- [Vercel: The rise of the AI crawler](https://vercel.com/blog/the-rise-of-the-ai-crawler)
- [Tripledart: Why your site is invisible to ChatGPT and Claude](https://www.tripledart.com/research/why-your-site-is-invisible-to-chatgpt-and-claude)
- [Exa people search benchmark](https://exa.ai/blog/people-search-benchmark)
- [LinkedIn Hiring Assistant AI transparency](https://business.linkedin.com/hire/ai-transparency/hire)
- [VentureBeat on Hiring Assistant](https://venturebeat.com/ai/linkedin-upgrades-its-recruiter-with-an-ai-hiring-assistant)
- [PPC Land: Google spam policies now cover AI Overviews](https://ppc.land/google-spam-policies-now-officially-cover-ai-overviews-and-ai-mode-in-search)
- [Built In: hidden AI prompts in resumes](https://builtin.com/articles/hidden-ai-prompts-in-resume)
- [Let's Data Science: study on resume prompt injections](https://letsdatascience.com/news/applicants-hide-prompts-in-resumes-becd8ae8)
- [Metaview: resume prompt injection](https://www.metaview.ai/resources/blog/resume-prompt-injection)
- [PPC Land: llms.txt, 97% get zero requests](https://ppc.land/llms-txt-adoption-rises-8-8x-but-97-of-files-get-zero-ai-requests/)
- [Google ProfilePage structured data](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [hireEZ: sourcing on GitHub](https://hireez.com/blog/how-to-source-candidates-on-github/)
- [Metaview: AI candidate sourcing](https://www.metaview.ai/resources/blog/ai-candidate-sourcing)
- [UNDP JPO Service Centre: UNOPS](https://www.undp.org/jposc/united-nations-partnerships/unops)
- [The Interview Guys: LinkedIn SEO 2026](https://blog.theinterviewguys.com/?p=11158)

---

## Later discussion: research articles from your own repos

Short answer: yes, worth doing. Do it as articles first and papers second.

- **Strongest candidate: the brain-tumour benchmark.**
  - Finding leakage that affected 69.6% of a popular MRI test set is a real, citable result.
  - So is the 30%+ gap between zero-shot multimodal LLMs and CNNs.
  - That's a proper short paper (or a workshop paper) and a great blog post.
- **Second: the UNOPS forecasting method** (censoring, Duan's smearing, stage-wise re-forecasts). It can only be written up as a methods note without any UNOPS data, and only with UNOPS approval.
- **Others:**
  - the Gaussian-splat pipeline and Sage (offline Roman-Urdu tutor) make good technical write-ups
  - the trading bots are better as "what I learned" posts
- **ORCID** is free and takes 5 minutes; get one before the first paper.
- **arXiv** needs an endorsement for first-time submitters, usually from a professor. Ask a UW–Madison faculty member who teaches ML.
