# ⚡ ElectroScope — Predictive Political Strategy Dashboard

A browser-based electoral analytics platform built for political strategists and campaign analysts. ElectroScope transforms raw candidate data into actionable intelligence using a multi-factor scoring engine, probabilistic win forecasting, and AI-generated strategic reports.

---

## Live Demo

> Deploy to Vercel: `vercel deploy --prod` (see Deployment section below)

---

## Problem Statement

Modern elections — especially in demographically complex regions like India — are influenced by overlapping factors: caste dynamics, religious affiliation, historical performance, and digital sentiment. Strategists lack a unified tool that quantifies these variables into a comparative matrix to determine the Probability of Win (PoW) against specific opponents.

ElectroScope solves this by providing:
- A **weighted multi-factor scoring matrix** for 2–4 candidates
- **Probabilistic win forecasting** across turnout scenarios
- **Demographic intelligence** per constituency
- **AI-generated strategic recommendations** per candidate
- **What-if scenario simulation** for campaign planning

---

## Features

### 1. Multi-Factor Scoring Matrix
Score candidates across 6 dimensions:

| Factor | Description |
|---|---|
| Incumbency | Advantage or anti-incumbency risk |
| Party Strength | National/regional party machinery |
| Past Work | Legislative record and development projects |
| Personal Base | Loyalty base and previous victory margins |
| Religious/Caste Bloc | Community voting block alignment |
| Digital Sentiment | OSINT-derived public perception score |

Each factor is weighted per constituency's historical voting behavior. Weights auto-update when a sample constituency is selected.

### 2. Probability of Win (PoW) Forecasting
Uses a numerically stable log-sum-exp softmax (k=0.08) on weighted composite scores. Three turnout scenarios:
- **Low** (< 55%) — penalises incumbents, benefits challengers
- **Base** (55–70%) — neutral baseline
- **High** (> 70%) — benefits incumbents with strong ground presence

Each PoW value includes a **confidence margin** (±%) derived from score variance and constituency swing voter percentage.

### 3. Constituency Intelligence Panel
When a sample constituency is selected, a collapsible panel shows:
- Total voter count and historical turnout (2019, 2024)
- Religious composition breakdown
- Caste composition breakdown
- Key electoral issues
- Incumbency advantage assessment
- Auto-applied factor weights with rationale

### 4. Scenario Simulator
Ask "What happens to PoW if Candidate A improves Digital Sentiment from 55 to 75?" — drag any factor slider and see all PoW values update in real time. Shows impact classification: MINIMAL / MODERATE / SIGNIFICANT / MAJOR REALIGNMENT.

### 5. Head-to-Head Comparison
Direct face-off between any two candidates:
- Factor-by-factor battle table with winner highlighting
- Composite score and PoW comparison
- Factor advantage balance bar
- Dynamic key insight paragraph

### 6. AI Strategy Report
Powered by Claude (claude-sonnet-4-20250514). Works without an API key using realistic mock data:
- **Winner banner** with projected frontrunner analysis
- **Strategic gap cards** — unique contextual recommendation per candidate based on their rank, strengths, and vulnerabilities
- **Sentiment breakdown** — positive/neutral/negative bars with top issue tags
- **Swing voter insight** and **turnout warning** cards

### 7. Visualization Tabs
- **Matrix Table** — color-coded heat map (red/yellow/green) with crown badge on leader
- **Radar Chart** — overlaid factor polygons per candidate
- **PoW Gauge** — donut charts with confidence margin display

### 8. Data Import / Export
- **CSV/JSON drag-and-drop import** with full validation and sample template download
- **PDF export** — captures current tab as A4 landscape PDF

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 |
| Charts | Recharts 3 |
| CSV Parsing | PapaParse 5 |
| PDF Export | html2canvas + jsPDF 4 |
| AI | Anthropic Claude API (`@anthropic-ai/sdk`) |
| IDs | uuid v13 |
| Testing | Vitest + fast-check (property-based) |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Install & Run

```bash
cd electroscope-dashboard
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Run Tests

```bash
npm run test
```

7 property-based tests covering:
- Composite score bounds
- PoW sum invariant
- Turnout scenario differentiation
- Weight reset correctness
- Invalid weight detection
- Cell color threshold mapping
- CSV round-trip data preservation

---

## AI Analysis Setup (Optional)

The app works fully without an API key — mock analysis loads automatically.

To enable live Claude analysis:

1. Create a `.env` file in the project root:
```
VITE_ANTHROPIC_API_KEY=sk-ant-your-key-here
```

2. Restart the dev server. The "Generate Analysis" button will call the real Claude API.

> Note: `.env` is gitignored and will never be committed.

---

## Sample Constituencies

Three pre-loaded Indian constituencies with realistic candidate data and demographic profiles:

| Constituency | State | Key Characteristic |
|---|---|---|
| Varanasi | Uttar Pradesh | Religious identity and incumbency dominate |
| South Mumbai | Maharashtra | Business-driven, track record matters most |
| Bengaluru South | Karnataka | Urban tech seat, digital presence key |

---

## Project Structure

```
src/
├── components/
│   ├── CandidateForm.tsx       # Manual candidate entry with validation
│   ├── ConstituencyPanel.tsx   # Demographic intelligence panel
│   ├── Dashboard.tsx           # Tab router + PDF export
│   ├── FileUpload.tsx          # CSV/JSON drag-and-drop import
│   ├── HeadToHead.tsx          # Direct candidate comparison
│   ├── MatrixTable.tsx         # Color-coded scoring matrix
│   ├── PoWGauge.tsx            # Donut chart PoW display
│   ├── RadarChartView.tsx      # Factor radar chart
│   ├── ScenarioSimulator.tsx   # What-if analysis tool
│   ├── StrategyReport.tsx      # AI report with cards
│   └── WeightSliders.tsx       # Linked weight sliders
├── data/
│   └── mockConstituencies.ts   # Sample data + demographics
├── engine/
│   └── scoringEngine.ts        # Pure scoring functions
├── services/
│   └── claudeApi.ts            # Claude API + mock fallback
├── types/
│   └── candidate.ts            # TypeScript interfaces
└── App.tsx                     # Global state + layout
```

---

## Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel login
vercel deploy --prod
```

Set `VITE_ANTHROPIC_API_KEY` as an environment variable in the Vercel dashboard if you want live AI analysis in production.

### Build for Any Static Host

```bash
npm run build
# Output in dist/ — deploy to Netlify, GitHub Pages, S3, etc.
```

---

## Architecture Notes

**PoW Model:** Uses log-sum-exp softmax with k=0.08 to prevent numerical overflow on 0–100 score ranges. Turnout modifiers shift scores before softmax: incumbents get -5 in low turnout and +3 in high turnout. Confidence margin is derived from score variance plus constituency swing voter percentage.

**Scoring Engine:** Pure functions with no side effects — fully testable and reusable. `computeCompositeScore` is a simple weighted sum; `computePoW` applies the numerically stable softmax.

**State Management:** Single `App.tsx` with `useState` — no Redux needed for 2–4 candidates and 6 factors.

**AI Fallback:** `generateStrategyReport` checks for a valid API key and falls back to `generateMockReport` silently. Mock recommendations are contextual — each candidate gets a unique strategy based on their rank, strongest factor, weakest factor, and incumbency status.

---

## License

MIT
