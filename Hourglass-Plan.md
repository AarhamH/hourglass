# Hourglass: Business & Go-to-Market Plan

> **One-liner:** Hourglass stops brands from running creator ads after their usage rights have expired, and prompts them to renew rights on their best-performing ads before those rights run out.
>
> **Founder constraints:** under $1K budget · 10–20 hrs/week · side-income goal ($500–$3K MRR) · moderate risk tolerance · full-stack, mobile, AI and automation skills
>
> *Researched December 2026. Prices and figures come from the sources at the bottom. Check them again before relying on them.*

---

## Table of Contents
1. [Summary](#1-summary)
2. [The problem and who pays](#2-the-problem-and-who-pays)
3. [Competition](#3-competition)
4. [Product](#4-product)
5. [Pricing](#5-pricing)
6. [Marketing and customer acquisition playbook](#6-marketing-and-customer-acquisition-playbook)
7. [30-day plan and validation](#7-30-day-plan-and-validation)
8. [Risks](#8-risks)
9. [A realistic outlook](#9-a-realistic-outlook)
10. [Tech stack and infrastructure](#10-tech-stack-and-infrastructure)
11. [Name](#11-name)
12. [Sources](#12-sources)

---

## 1. Summary

The opportunity is real but narrower than it first looks. These are the things that will decide whether it works:

1. **Who you target.** Many cheap UGC marketplaces already sell *perpetual* rights, so those buyers have nothing to track. Your customers are brands that make direct, **time-limited** deals with influencers and run **Partnership ads**, where the creator's whitelisting fee is often around 30% of their base fee per month.
2. **How you position it.** "Compliance software" is hard to sell. **"Keep your winning creator ads running legally"** is a growth message, and media buyers will act on it.
3. **How you build it.** Start without any Meta API access, using manual audits and a public-page overlay. Add the Marketing API once you have paying pilots, because it requires Business Verification and App Review, which reportedly takes 10–20 days.

---

## 2. The problem and who pays

### How it fails
- Media buyers copy winning ads into new ad sets and bring them back in slow months.
- Meta Ads Manager has **no field for an expiry date**.
- The person who negotiated the contract has often left the company.
- Nothing in Meta stops the ad from running.

### Why it's urgent now
Creators have started fighting back. **ExpiredAds** checks brands' ads daily on creators' behalf and takes 25% of whatever it recovers. Demand-letter templates are spreading. Brands that never thought about this are now getting invoices.

### How much is at stake (2026 benchmarks)

| Item | Typical rate |
|---|---|
| Base fee for a UGC video | $150–300 |
| Paid usage rights | 15–30% of base fee per 30 days |
| Whitelisting / Partnership ads | 25–50% of base fee per month, commonly about 30% |
| Category exclusivity | +50–100% |
| Example settlement (illustrative only) | $45K for content used 18 months after the license expired |
| Documented brand loss | A single missed expiry cost $51,744 |

**Exposure math to use in sales calls:** a brand with 40 creator ads in rotation, a quarter of them past their window, at a $1,500 average base fee and 30% a month, owes about **$4,500 a month in unpaid fees**, plus legal and reputational risk.

### Ideal customer profile (ICP)

| Segment | Description | Priority |
|---|---|---|
| **DTC brands** | Spend roughly $30K–$500K a month on Meta, have 20–200 creator assets, and make some direct influencer or Partnership ad deals. The buyer is the Head of Growth, a creative strategist, or the influencer manager. | Primary |
| **UGC and performance agencies** | Manage creator content across 5–30 client brands. One agency can mean 10 brands. | Secondary (higher value per account) |
| **Not a fit** | Brands that only buy from marketplaces with perpetual rights (JoinBrands, Insense, Trend), and enterprises already on CreatorIQ or Aspire | Avoid |

---

## 3. Competition

| Player | What they do | Gap you exploit |
|---|---|---|
| **Aspire, CreatorIQ, GRIN** | Enterprise influencer platforms. Aspire tracks expiry dates. | Expensive and built for enterprises. Rights are often stored as free text. They don't show up inside Ads Manager, where duplicated ads actually get launched. |
| **Spreadsheets** | What most mid-size brands use | Nobody looks at the sheet when they duplicate an ad set |
| **ExpiredAds** (creator side) | Catches brands and charges them | Your marketing story: "they're already scanning your ads" |
| **Motion ($999/mo), Foreplay ($49–389/mo)** | Creative analytics connected to ad accounts | **Biggest threat:** either could add rights tracking. Your defence is depth (contract extraction, renewals) and possibly becoming their partner or acquisition target. |

Industry commentary from late 2026 says brands still need "a custom layer that flags license expiration dates automatically."

---

## 4. Product

### Core loop
```
Contracts in → AI extracts terms → human confirms → assets linked to ads
      → live status on every ad (🟢 ok · 🟡 expiring ≤14d · 🔴 expired & running)
      → alerts (email/Slack) → one-click "Renew" or "Pause"
```

### MVP features (ship in about 6–8 weeks)
1. **Rights ledger (web app).** Upload PDFs or forward contract emails. An LLM extracts the creator, the assets, the usage type (organic, paid, whitelisting), the channels, start and end dates, exclusivity, and the fee basis. **A person confirms every extraction.**
2. **Linking assets to ads**, using several methods in order of reliability:
   - Partnership ads carry the creator's handle explicitly, so match on that.
   - Link by ad ID or creative ID (pasted in, later pulled from the API).
   - Perceptual hashing of video frames, compared against the delivered files in a Google Drive folder.
   - **Avoid face recognition entirely.** It brings in biometric privacy law such as Illinois BIPA.
3. **Chrome extension overlay.** Status badges on Meta Ad Library pages and the Ads Manager ads table, plus a warning when someone duplicates an ad that has expired or is about to.
4. **Alerts.** A weekly digest plus Slack and email alerts 30, 14 and 3 days before expiry, and "expired and still running."
5. **Renewal email.** A pre-filled renewal offer to the creator, priced as base × usage % × months.

### Post-MVP roadmap (what makes people pay)
The MVP proves the ledger. What earns $149–349/mo is the product **running on its own** (no manual ad entry), **showing its value in dollars**, and **fitting how teams already work**. Ranked by effect on willingness to pay. Build phases 5–8 in `.claude/skills/build-mvp/phases.md` follow this order.

**Tier 1: required before charging Growth/Agency prices**
1. **Meta ad sync (`ads_read`).** Nightly sync of every live ad, its creative and partnership handle, then auto-linking by handle, ad/creative ID and pHash. Removes manual ad entry, the biggest weakness today. Starts on Standard Access with pilots as app testers (see Meta access below).
2. **Auto-pause (`ads_management`).** Opt-in rules: "pause when rights expire" or "pause unless renewed within N days", with a dry-run and an approval step first. Turns "we warn you" into "you can't get caught".
3. **Spend at risk.** Pull spend per ad and show "$12,400 of spend in the last 30 days is on ads with expired rights". The ROI line for sales, the dashboard and renewals.
4. **Contracts in without uploads.** E-signature webhooks (DocuSign, PandaDoc, Dropbox Sign), a per-org forwarding address (`contracts@<org>.hourglass.app`) and a watched Google Drive or Dropbox folder. An empty ledger churns.

**Tier 2: differentiation**
5. **Creator renewal portal.** Instead of an email draft, send a link: the creator reviews new terms, e-signs and is paid through Stripe Connect. Closes the loop, leaves an audit trail, and adds a second revenue line (a small per-renewal fee). Creators who use it become a channel to brands.
6. **More ad platforms.** TikTok Spark Ads via the TikTok Business API first (TikTok US has no public ad library), then YouTube/Google Ads, Pinterest and Snap. Being cross-platform is the moat against creator platforms adding alerts.
7. **Creator-platform imports.** Pull creators and terms from Billo, Insense, #paid, Grin, Aspire and CreatorIQ (CSV first, APIs where they exist), so Hourglass sits on top of them rather than competing.
8. **Proof-of-rights PDF.** One click per ad: the contract clause, term dates, ad screenshots and pause history (uses the phase 4 snapshot work). What legal and finance teams ask for in a dispute or brand-safety review.

**Tier 3: agencies and stickiness**
9. **Agency workspaces.** Many brands under one login, per-client roles, a read-only client view, and a white-labeled monthly "rights health" report. Price per brand. Agencies are the best customers, so design for them early.
10. **Meet teams where they work.** Microsoft Teams (alongside Slack), an ICS calendar feed of expiries, a public API with webhooks, then Zapier/Make and renewal tasks in Asana, Linear or Jira.
11. **More rights types.** Music licences, stock footage, model releases and AI voice/likeness clauses on the same ledger and alerts. Match on handles, IDs and pHash only; still no face recognition.

**Go-to-market additions:** make the Ad Age extension a lead magnet ("scan any brand's Ad Library: creator ads running past 90 days"); keep the 10-asset free tier but add a 14-day Growth trial so people see auto-pause and spend at risk; publish a security page with a read-only-first mode and audit log before asking for ad-account access (SOC 2 can wait).

**Sequencing:** Meta read sync → spend at risk → auto-pause, then contract intake, then agency workspaces, then TikTok and the creator portal. Keep the extension (phase 3) as the acquisition tool. Treat the Go worker (phase 4) as infrastructure to build once the Meta sync creates real load; it can come after phase 5. **Gate:** don't start Tier 2 until 3+ customers are paying, and re-rank after the discovery calls in section 7.

### Technical setup
See **[Section 10: Tech stack and infrastructure](#10-tech-stack-and-infrastructure)** for the full stack. It's a hybrid: TypeScript for the web app and extension, and a Go worker on the home Ubuntu server.

One-off costs outside the stack: Chrome Web Store $5, and an LLC for Meta Business Verification at about $50–500 depending on state.

### How you'll handle Meta access
- **Phase A (weeks 1–6):** No API. Manual audits through the public Ad Library website plus the extension overlay.
- **Phase B:** Meta app with **Standard Access**, which only works for people who have a role on your app. **Add each pilot customer as an app tester.** That's enough for 5–20 customers without App Review.
- **Phase C:** Business Verification, then apply for **Advanced Access** to `ads_read` with working client flows to show reviewers. The Full Access tier needs 500 API calls in 15 days, which pilots will produce.

---

## 5. Pricing

| Plan | Price | Includes |
|---|---|---|
| **Free audit** | $0 | One-time scan of current ads: an exposure report with a dollar estimate |
| **Starter** | $49/mo | 1 brand, up to 50 tracked assets, email alerts, extension |
| **Growth** | $149/mo | 1 brand, 250 assets, Slack alerts, renewal workflow; ad sync, spend at risk and auto-pause once the API is live |
| **Agency** | $349/mo | Up to 10 brands, read-only client view, white-labeled reports (consider per-brand pricing) |

For reference, Foreplay charges $49–389/mo and Motion $999/mo or more.
**Path to your goal:** about 8 Growth customers plus 2 Agency customers is roughly **$1.9K MRR**.

---

## 6. Marketing and customer acquisition playbook

### 6.1 Positioning and messaging

**Positioning:**
> For DTC growth teams running creator ads on Meta, Hourglass is the rights tracker that lives *inside Ads Manager*. It flags expired creator content before you duplicate it, and reminds you to renew your winners before they go dark. Unlike spreadsheets or enterprise influencer platforms, it works where media buyers actually work.

**Three messages, each matched to a buyer:**

| Buyer | Their fear or goal | Message |
|---|---|---|
| Head of Growth / Founder | Surprise invoices and legal letters | "Creators now have bots scanning your ads. Know before they do." |
| Media buyer / Creative strategist | Losing their best ads | "Never lose a winning creator ad to an expired license again." |
| Influencer manager | Spreadsheet chaos, blame | "Your contracts, automatically connected to the ads actually running." |

**Words to use:** *exposure, winning ads, renewal, inside Ads Manager, 5-minute setup.*
**Words to avoid:** *compliance, legal, violation, illegal.* They sound scary and accusatory, and they pigeonhole the product.

---

### 6.2 Main approach: the free rights audit (warm outreach that offers proof)

This is your most important channel. It turns public data into a personal reason for someone to reply.

**Step 1: Build the prospect list from the Meta Ad Library (free)**
- Search for ads labelled **"Paid partnership with @creator"** and creator-style UGC.
- Keep brands where several creator ads show **"Started running" more than 90 days ago**.
- Record: brand, number of long-running creator ads, oldest start date, and screenshots.
- Find the decision-maker on LinkedIn (Head of Growth, Performance Marketing Lead, Founder at smaller brands). Get emails with free tiers of Apollo or Hunter.
- **Target:** 50 qualified brands in week 1–2, then 25 new ones each week.

**Step 2: Personalised audit snapshot**
- A one-page PDF or Loom video (90 seconds) showing their long-running creator ads and an exposure estimate based on public benchmark rates.
- **Never claim a violation.** You can't see their contracts. Say "may be past a typical usage window."

**Step 3: Outreach sequence (3 messages over 10 days)**

> **Message 1 (day 0), email or LinkedIn DM**
> Subject: {N} of your creator ads have been live since {month}
>
> Hi {name}, I was looking at {brand}'s Ad Library. {N} creator ads, including @{creator}'s, have been running since {date}. Most paid-usage licenses run 30–90 days, and creators now use tools like ExpiredAds to catch overruns and invoice for them.
>
> I put together a quick snapshot (attached / 90-sec Loom). If useful, I can check it against your actual contracts for free. It takes 15 minutes, and there's no pitch unless it finds something.

> **Message 2 (day 4), add value**
> Quick follow-up. For context, whitelisted ads usually license at about 30% of the creator's base fee per month, so one top ad running 6 months past term adds up fast. Happy to run the free check if it's helpful.

> **Message 3 (day 10), close the loop**
> Last note from me. If tracking creator rights isn't a headache for {brand}, no worries. If it is, I'm taking 5 more brands into a free pilot this month.

**Step 4: Audit call (15–20 min) leads to a pilot**
- They share contracts, or just a list of creators, end dates and ads. You return an exposure report within 48 hours.
- Close: *"Want me to keep this up to date automatically? First month free, then $149/mo."*

**Funnel targets (per 100 audit snapshots sent):**

| Stage | Target rate | Count |
|---|---|---|
| Replies | 10–15% | 10–15 |
| Audit calls | 50% of replies | 5–7 |
| Free pilots | 50% of calls | 3–4 |
| Paid conversions | 50% of pilots | 2 |

At about 2 customers per 100 snapshots, roughly 500 snapshots over 4–5 months gets you to about 10 customers. Use AI to speed up the snapshots, but review each one yourself.

---

### 6.3 Free tool: the "Hourglass: Ad Age" Chrome extension (top of the funnel)

Give away part of the product so media buyers install it for their own reasons.

- **What it does:** On any brand's Ad Library page, it shows **how long each ad has been running**, flags **creator and partnership content**, and sorts by age. Media buyers already use the Ad Library to research competitors, and "longest-running ad = proven winner" is a known tactic.
- **Why it works:** It's useful on its own for competitor research. When someone looks at their **own** brand, it shows: *"12 creator ads running more than 90 days. Track their rights with Hourglass →"*
- **Distribution:** Chrome Web Store search ("ad library," "facebook ads spy," "ad age"), Product Hunt, and posts in media-buyer communities.
- **Cost:** About 1–2 weekends of build time, reusing the overlay code from the paid product.

---

### 6.4 Free tool: usage-rights fee calculator (search traffic plus leads)

- A free web page: enter the base fee, usage type, duration and exclusivity, and it shows a fair license fee using standard formulas.
- **Two audiences:** brands budgeting deals and creators pricing deals. Both search for this ("UGC usage rights pricing," "whitelisting fee calculator").
- **Lead capture:** "Get a reminder before this license expires. Enter your email." That's the product's core loop in miniature.
- Add matching SEO pages: *"How long do UGC usage rights last?", "Whitelisting vs paid usage," "What to do when a creator license expires."*

---

### 6.5 Content engine (about 2 hrs a week)

**Format:** Data-led posts on **LinkedIn** (brand marketers) and **X** (media buyers and DTC operators).

**Ideas for the first 8 posts:**
1. "I scanned 50 DTC brands' Ad Libraries. X% are running creator ads older than 6 months." *(aggregate data only, no brands named)*
2. "The $51K mistake: how one duplicated ad set ran a year past its license"
3. "Whitelisting fees explained in one chart"
4. "Why Meta Ads Manager needs an expiry-date field (and the workaround)"
5. "Creators now have bots scanning your ads. Here's what that means for brands."
6. "Your best ads are your most legally exposed ads." *(the longest-running winners are the most likely to be past term)*
7. "Renew or retire: a 3-question framework for expiring creator ads"
8. A build-in-public update: "First 5 brands audited. Here's what we found." *(anonymised)*

**Rule:** **Never publicly name a specific brand as violating rights.** You don't know their contracts, and it creates defamation risk. Publish aggregate, anonymised findings only.

**Monthly lead magnet:** a "State of Creator Ad Rights" one-pager (aggregate stats and benchmarks), gated behind an email address.

---

### 6.6 Agency partnerships (the fastest way to scale)

One agency relationship can bring in 5–30 brands.

- **Targets:** UGC agencies, performance creative agencies and influencer agencies that run Partnership ads for clients. Find them on LinkedIn, Clutch, and in UGC creator communities where they recruit.
- **Offer:**
  - **Agency plan** at $349/mo for up to 10 brands, *or*
  - **Reseller / referral:** 20–30% recurring commission on brands they refer, plus white-label client reports with the agency's logo
- **Pitch:** *"Protect your clients and look proactive. Send them a monthly rights report with your logo on it."*
- **Goal:** 2 agency partners by month 3.

---

### 6.7 Communities (help first, pitch rarely)

| Community | How to show up |
|---|---|
| Media-buyer Slack/Discord groups (e.g., DTC- and paid-social-focused) | Answer questions about whitelisting and Partnership ads. Share the free calculator. |
| r/PPC, r/FacebookAds, r/ecommerce | Useful answers. Mention the extension only when it's directly relevant. |
| UGC creator communities | Talk to the *agencies* recruiting there, not the creators |
| DTC newsletters | Later (month 3+): sponsor one issue (about $200–500) once you have a case study |
| LinkedIn groups and comment threads | Comment on posts by DTC operators and influencer-marketing voices |

---

### 6.8 Referral partners (later, months 3–6)

- **Influencer and media lawyers:** they draft the contracts. Give them a referral link and a co-branded "rights tracking checklist."
- **UGC marketplaces that sell time-limited rights:** integration or co-marketing ("track the licenses you buy here").
- **Creative analytics tools (Foreplay, Motion, Atria):** pitch an integration. Even if they say no, you're on their radar as a possible acquisition.

---

### 6.9 Launch moments

| When | Launch | Goal |
|---|---|---|
| Week 4–5 | "Hourglass: Ad Age" free extension on Product Hunt plus a Chrome Web Store listing | 200+ installs, a list of media buyers |
| Week 6–8 | Hourglass pilot announcement as a build-in-public post | Pilot sign-ups |
| Month 3 | First case study: *"How {brand} found $X in license exposure in 15 minutes"* | Credibility for outreach |
| Month 4+ | Product Hunt launch of the full Hourglass | Wider reach, backlinks |

---

### 6.10 Marketing budget (under $1K in total, including product costs)

| Item | Cost |
|---|---|
| Domain plus a simple landing page (Vercel / Framer free tier) | ~$15 |
| Apollo / Hunter free tiers for emails | $0 |
| A separate sending domain plus mailbox for outreach (to protect your main domain) | ~$10–20/mo |
| Loom free tier for audit videos | $0 |
| Chrome Web Store fee | $5 |
| One newsletter sponsorship (month 3+, optional) | $200–500 |
| **Total for the first 3 months** | **About $100–600** |

**Compliance:** Follow CAN-SPAM and GDPR rules for cold email. Use a real business address and an easy opt-out, and email business addresses only. Send at low volume (20–40 a day), each message personalised.

---

### 6.11 Weekly marketing routine (fits about 8–10 of your 15 hrs)

| Activity | Hours/week |
|---|---|
| Building the prospect list (Ad Library + LinkedIn) | 2 |
| Audit snapshots plus outreach (about 25 personalised) | 3–4 |
| Audit and pilot calls | 1–2 |
| Content (2 posts) plus community replies | 2 |
| **Total** | **8–10** |

The remaining 5–10 hours go to product work.

---

### 6.12 Metrics to track (simple spreadsheet)

| Metric | Month 1 target | Month 3 target |
|---|---|---|
| Audit snapshots sent | 100 | 300 cumulative |
| Reply rate | ≥10% | ≥12% |
| Audit calls | 8 | 25 cumulative |
| Active pilots | 3 | — |
| Paying customers | 1–2 | 6–8 |
| MRR | $50–300 | $700–1,200 |
| Ad Age extension installs | — | 300+ |
| Agency partners | 0 | 1–2 |

---

## 7. 30-day plan and validation

| Week | Focus | Output |
|---|---|---|
| **1** | Discovery calls, **no code yet** | 10 conversations with growth leads, influencer managers and agency owners. Questions: how they track rights today, the last time something went wrong, who owns the problem, what they'd pay. Start the prospect list. |
| **2** | Manual audits | 10 audits done with the Ad Library and a spreadsheet, aiming for 5+ brands that share contracts with you. First outreach batch. |
| **3** | Build the rights ledger MVP | Contract upload, LLM extraction, confirm screen, expiry dashboard, email alerts |
| **4** | Pilot | 3 brands on the ledger (free, or $49 if they're keen). Start forming the LLC and Business Verification. |
| **5–8** | Extension, plus Meta app with Standard access for pilot testers | Badges in Ads Manager and the Ad Library, Stripe billing, renewal email, "Hourglass: Ad Age" free extension launch |

### Validation checklist (by day 45)
- [ ] At least 7 of 10 discovery calls confirm rights are tracked in a spreadsheet or not at all
- [ ] At least 3 of 10 audits find ads that are actually expired and still running, checked against real contracts
- [ ] At least 3 brands pay, even $49
- [ ] At least 1 agency shows interest in using it across several brands

**Stop or pivot if** audits mostly find perpetual-rights content (pivot to creators or agencies), or nobody pays after 3 successful audits. One option then is selling the audit as a one-off service at around $299.

### Discovery-call questions
1. Walk me through what happens when you sign a creator deal. Where do the usage terms end up?
2. How do you know when a creator license expires today?
3. Has an ad ever run past its license? What happened?
4. Who would get blamed if a creator sent an invoice for overdue usage fees?
5. How many creator ads are running right now? How many involve Partnership or whitelisted ads?
6. What tools do you already pay for (Motion, Foreplay, an influencer platform)?
7. If this were solved inside Ads Manager, what would that be worth per month?

---

## 8. Risks

| Risk | Severity | How to handle it |
|---|---|---|
| Motion or Foreplay adds the feature | High | Go deep on contract extraction, renewals and the agency view. Approach them about a partnership early. |
| Meta changes its pages and breaks the extension | Medium | Keep the overlay thin and the logic in your backend. Move to the API as the main data source. |
| Meta API review is delayed or rejected | Medium | Tester-role access for pilots, the manual Ad Library path as a fallback, and a solid privacy policy and data-use documentation |
| Contract terms extracted wrongly | Medium | Always confirm with a person. Say clearly that this is not legal advice and show which clause each term came from. |
| Faces and biometrics | High if you use them | Don't. Use hashes, handles and IDs only. |
| Contracts are sensitive (fees, personal details) | Medium | Row-level security, encrypted storage, delete data on request, keep the minimum |
| Defamation from public content | Medium | Never name brands as violators. Aggregate data only. |
| Cold email deliverability and compliance | Low–Medium | Separate sending domain, low volume, CAN-SPAM opt-out |
| Your day job | ⚠️ Check | Read your employment agreement's IP and moonlighting clauses. Build only on personal hardware and accounts. |
| "Hourglass" name and trademark | Medium | Common word: check USPTO (Classes 9 and 42), domains (`gethourglass.com`, `hourglass.ads`, `hourglassapp.io`) and the Chrome Web Store before buying anything. Keep Overrun or Encore as fallbacks. |
| Home server outage (power, ISP) | Low–Medium | Only background jobs run at home. Queued jobs wait in Postgres. Expiry alerts run in the cloud (Supabase Edge Functions). A UPS (~$60–80) covers short power cuts. |
| Two languages (Go + TypeScript) drifting apart | Low | Generate types for both from the SQL migrations (sqlc and Supabase type generation) and from shared JSON Schemas |

---

## 9. A realistic outlook
- **Fastest realistic path:** first paying pilot in 4–6 weeks, $1K MRR in about 4–6 months, $2–3K MRR in 9–12 months if agencies pick it up.
- **Upside:** if agencies take it on, this can grow beyond side income, and there's a plausible acquirer in creative-analytics or influencer platforms.
- **The single most important thing in the first two weeks:** do the **10 manual audits before writing any code**. They test demand, become your sales material, and show which asset-to-ad matching method actually matters.

---

## 10. Tech stack and infrastructure

### Approach: a hybrid stack
- **TypeScript** where it's required or clearly best: the **Chrome extension** (it has to be JavaScript) and the **web dashboard**.
- **Go** for the **background worker** on the home Ubuntu server. It deploys as one binary, uses about 20–50MB of memory, and runs jobs in parallel with goroutines.
- **Postgres (Supabase) is the single source of truth.** Types for both languages are generated from the SQL migrations.

Performance note: the real bottlenecks are Meta API rate limits, waiting on the Claude API, and ffmpeg (written in C), and none of these depend on your language. Go is chosen for **cost, reliability and easy deployment** on the home server, not because customers would notice the speed.

### Repo layout
```
hourglass/                  (pnpm workspaces + Turborepo for TS; Go module for worker)
├─ apps/web          Next.js dashboard + API         → Vercel
├─ apps/extension    WXT (MV3) Chrome extension       → Chrome Web Store
├─ apps/worker-go    Go worker: hashing, extraction, PDFs, Meta sync → Ubuntu server
│   ├─ cmd/worker/main.go        # pgmq poll loop, graceful shutdown
│   ├─ internal/hashing/         # ffmpeg → frames → pHash → bigint
│   ├─ internal/extract/         # Claude PDF → rights terms (JSON Schema validated)
│   ├─ internal/snapshot/        # audit/exposure PDFs via chromedp
│   ├─ internal/meta/            # Graph API client + rate limiter
│   └─ internal/db/              # sqlc-generated
├─ packages/core     TS: rights-status logic, generated Zod, API client
├─ packages/schema   JSON Schemas (rights terms, job payloads) → Zod + Go structs
└─ supabase/         SQL migrations, RLS policies, edge functions
```

### Keeping the two languages in sync
```
supabase/migrations/*.sql   ← the one source of truth
   ├─ supabase gen types     → TypeScript types (web + extension)
   └─ sqlc generate          → Go structs + type-safe queries (worker)

packages/schema/*.json      ← JSON payloads (rights terms, job messages)
   ├─ json-schema-to-zod     → Zod validators (TS)
   └─ go-jsonschema          → Go structs
```
The job queue is **pgmq**, which is just SQL functions, so it doesn't depend on either language: the Next.js side adds jobs and the Go worker processes them.

### Web app and extension (TypeScript)

| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js** (App Router) on **Vercel** | Free tier, preview builds for every branch, server actions |
| UI | **Tailwind + shadcn/ui + TanStack Table** | A polished B2B look quickly; handles large asset and ad tables |
| Database access | Supabase SQL migrations, **generated TS types**, supabase-js as the logged-in user | Row-level security enforces tenant isolation in the database |
| Time-critical alerts | **Supabase Edge Functions** triggered by **pg_cron** | Alerts run in the cloud and don't depend on the home server |
| Chrome extension | **WXT** (Vite, Manifest V3, React) with **Shadow DOM** | Fast builds and hot reload; Meta's CSS can't break the badges |
| Email | **Resend + React Email** | Free tier |
| Slack | Incoming webhooks, moving to a Slack app later | Easiest to start |
| Payments | **Stripe** Checkout, Customer Portal and webhooks | No billing screens to build |

### Go worker (home Ubuntu server)

| Need | Library or tool |
|---|---|
| Postgres | **pgx** + **sqlc** (direct connection to Supabase via its session pooler) |
| Queue | **pgmq** via plain SQL (`pgmq.read`, `pgmq.archive`), with a visibility timeout so failed jobs are retried |
| Perceptual hashing | **ffmpeg** (`os/exec`, 1 frame per second) → **goimagehash** (pHash) → `bigint` column |
| Contract extraction | **anthropic-sdk-go** with PDFs sent directly and structured output, validated against the shared JSON Schema. Returns the quoted clause and page number for each term. |
| PDF snapshots | **chromedp** (headless Chrome) rendering an HTML template |
| Meta Graph API | `net/http` with a small typed client, rate-limited with `golang.org/x/time/rate`; tokens encrypted in Supabase Vault |
| Configuration and logging | `envconfig`, `log/slog` |
| Errors | `sentry-go` |
| Deployment | `GOOS=linux go build` → systemd unit (or a Docker image on GHCR) |
| Local AI (optional) | **Ollama** HTTP API for batch classification and drafting outreach |

### Video matching without a vector database
- Store a 64-bit pHash for each keyframe in `asset_hashes.hash bigint`.
- Match with Postgres's `bit_count((a # b)::bit(64)) <= 10`, which counts how many bits differ between two hashes. That's plenty fast for thousands of assets.
- **No face recognition** (biometric privacy law risk).

### Main tables
`orgs · members · creators · contracts · rights_terms` (usage type, channels, start/end, exclusivity, **source quote and page**, confirmed_by) `· assets · asset_hashes · ads` (ad ID, creative ID, partnership handle) `· ad_asset_links` (match method and confidence) `· alerts · subscriptions · audit_log`

Every table has `org_id` and a **row-level security policy**.

### Making the extension fast
- **One batched request** for the statuses of every ad ID on the page, never one request per ad.
- **Cache** statuses in `chrome.storage.session` for about 5 minutes, and show cached badges immediately while refreshing in the background.
- **Debounce the page-change watcher** (MutationObserver, about 300ms), limited to the ads table.
- **Load page selectors from a remote JSON config**, so you can fix them when Meta changes its pages without waiting for Chrome Web Store review. Config is allowed; remote code isn't under Manifest V3.
- Database index on `(org_id, platform_ad_id)` so the status lookup takes milliseconds.

### What runs where

| Workload | Where | Why |
|---|---|---|
| Customer-facing app and login | Vercel | Needs to stay up |
| Customer contracts and database | Supabase | Security reviews, backups, row-level security. **Never on the home server.** |
| Expiry alerts | Supabase Edge Functions + pg_cron | Don't depend on home internet or power |
| Video hashing, PDF snapshots, prospect-list jobs, Meta sync | **Go worker on the Ubuntu server** | CPU-heavy, fine to run in batches, free |
| Backend for the free Ad Age extension (beta) | Ubuntu server via Cloudflare Tunnel | Move to the cloud if installs grow |
| Test environment, CI runner, internal dashboards | Ubuntu server | Uptime doesn't matter |
| Local AI | Ubuntu server (Ollama, CPU) | Slow but free; batch work only |

**Server specs (16GB RAM, i7, 1TB):** plenty for the worker, ffmpeg, headless Chrome and a small local model (3–8B, quantized). Keep total memory use around 12GB.

### Home server setup
```
go worker (systemd)  → pulls jobs from Supabase pgmq; outbound connections only
cloudflared          → Cloudflare Tunnel, only for the Ad Age beta API (no router ports opened)
ollama               → optional local model
uptime-kuma          → monitors the Vercel app, Edge Functions and the worker heartbeat
restic               → nightly encrypted backups → Backblaze B2 (~$6/TB/mo)
tailscale            → private SSH and dashboard access from your own devices
```

**Hardening checklist**
- [ ] SSH keys only; `PasswordAuthentication no`, `PermitRootLogin no`
- [ ] `ufw default deny incoming` (the tunnel and Tailscale need no inbound ports)
- [ ] `unattended-upgrades` and `fail2ban` enabled
- [ ] The worker runs as a dedicated non-root user with a separate Supabase role/key that has only the permissions it needs
- [ ] Secrets in `/etc/hourglass/worker.env` (chmod 600), never in git
- [ ] UPS for short power cuts
- [ ] Check your ISP's terms if you run any public endpoint

### Where to build it
Develop **on the Ubuntu server (or another personal machine), not a work computer**, so the code is clearly your own under any employment IP or moonlighting clause.

### Monitoring, testing and CI/CD

| Area | Choice |
|---|---|
| Errors | Sentry (`@sentry/nextjs`, `sentry-go`) |
| Product analytics and feature flags | PostHog |
| Uptime | Uptime Kuma plus a worker heartbeat row in Postgres |
| Testing | Vitest (TS), `go test` (worker), Playwright (end-to-end), plus a **set of 20–30 real contracts with known answers** to measure extraction accuracy |
| CI/CD | GitHub Actions: Vercel deploys automatically; the Go binary is built and copied over SSH via Tailscale (or a GHCR image); WXT builds the extension zip |

### What I'd avoid
- **Hosting customer data on the home server:** uptime and trust problems
- **Go for the dashboard (templ/htmx):** doable, but slower for a data-heavy B2B UI and gives up Vercel previews
- **River** (Go job queue): excellent, but awkward to add jobs to from TypeScript; pgmq works from both languages
- **Redis/BullMQ, Kubernetes, microservices, a separate vector database:** unnecessary at this scale
- **Firebase:** contracts and rights are relational data

### Monthly cost (until about 10 customers)

| Service | Cost |
|---|---|
| Vercel, Supabase (free), Resend, Sentry, PostHog, GitHub, Cloudflare Tunnel, Tailscale | $0 |
| Claude API | A few dollars a month |
| Backblaze B2 backups | About $1–6 |
| Electricity for the home server | Already running |
| **Total** | **Under $15/mo** |

**First upgrade:** Supabase Pro at **$25/mo** (daily backups, no pausing on inactivity) as soon as the first customer pays.

---

## 11. Name
**Chosen name: Hourglass.** Tagline: "Every creator ad has an hourglass. See it." The free extension becomes **Hourglass: Ad Age**, and renewing a winning ad is "flipping the hourglass." Still to do: check USPTO (Classes 9 and 42), domains and the Chrome Web Store before committing. Fallbacks if it’s taken:

| Name | Tagline |
|---|---|
| **Overrun** | "Catch overruns before creators do." |
| **Encore** | "Renew your best creator ads before they go dark." |
| **Sunset** | "Sunset ads on time, renew the winners." |
| **Cleared** | "Every ad, cleared to run." |
| **Keepr** | "Keep your winning creator ads live." |

---

## 12. Sources
- [Meta Developers – Marketing API Access Tier update](https://developers.meta.com/blog/updates-to-ads-management-standard-access-feature/)
- [Meta Permissions Reference](https://developers.facebook.com/docs/permissions)
- [Skaler – Meta Marketing API 2026](https://skaler.app/blog/meta-marketing-api)
- [Facebook Ads API App Review 2026 guide](https://singhamandeep.com/facebook-ads-api-permission-app-review/)
- [Climent Media – Marketing API access](https://climentmedia.com/learn/meta-marketing-api-access/)
- [Gigapay – Usage rights & whitelisting fees 2026](https://www.gigapay.com/blog/influencer-usage-rights-whitelisting-fees-in-2026)
- [Pitchbrand – UGC usage rights pricing](https://www.pitchbrand.co/blog/ugc-usage-rights-the-ultimate-pricing-and-licensing-guide)
- [UgcAd – UGC rates 2026](https://ugcad.ai/blog/ugc-rates-guide-2026/)
- [Marketr – UGC cost 2026](https://www.marketrmedia.com/blog/how-much-does-ugc-cost-2026)
- [UGC Roster – Usage rights pricing](https://www.ugcroster.com/blog/ugc-usage-rights-pricing-ads-whitelisting-2026)
- [StackBriefly – Influencer platforms compared](https://stackbriefly.com/blog/influencer-marketing-platforms-2026-grin-creatoriq-aspire-upfluence-modash)
- [Influencers Time – Content licensing gap](https://www.influencers-time.com/40000-creator-networks-closing-the-content-licensing-gap/)
- [Archive – Content rights management platforms](https://archive.com/blog/influencer-marketing-platforms-content-rights-management)
- [Adlibrary – Motion vs Foreplay](https://adlibrary.com/posts/motion-vs-foreplay)
- [Foreplay – Motion comparison](https://www.foreplay.co/comparison/motion)
- [rule1 – Motion pricing](https://rule1.ai/articles/motion-pricing)
- [ExpiredAds](https://expiredads.com/)
- [MicroGaps – UGC rights tracker gap](https://www.microgaps.com/gaps/ugc-usage-rights-expiration-tracker-dtc-brands)
- [Modliflex – Usage rights expired](https://www.modliflex.com/blog/usage-rights-expired)
- [Digiday – Brands misusing creator content](https://digiday.com/marketing/some-brands-will-continue-to-take-liberties-confessions-of-an-influencer-marketer-on-brands-misusing-creator-content/)
- [Terms.Law – Reuse demand letters](https://terms.law/2025/12/04/unauthorized-creator-content-reuse-demand-letters/)
