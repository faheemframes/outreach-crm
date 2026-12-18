# Outreach CRM

A lightweight, human-in-the-loop AI-powered B2B prospecting and LinkedIn outreach CRM built with Next.js, TypeScript, Tailwind CSS, SQLite, and Prisma.

It helps business development teams research target businesses, form operational problem hypotheses, draft personalised outreach messages, import/export prospects via CSV, manage follow-ups, and track leads from first contact to deal closure.

> **Compliance & Safety First:** This tool is strictly **human-in-the-loop**. It does **not** scrape LinkedIn, bypass platform restrictions, automate logins, store LinkedIn passwords/cookies, or automatically send messages. You always review, copy, and manually send every message on LinkedIn.

---

## UI Preview

### Live Outreach Dashboard
![Outreach CRM Dashboard](docs/screenshots/dashboard.png)

### Prospect Management
![Prospect Management Table](docs/screenshots/prospects.png)

### Prospect Detail & AI Message Studio
![Prospect Detail and AI Message Personalisation Studio](docs/screenshots/prospect-detail.png)

### 10-Stage Outreach Pipeline
![10-Stage Outreach Pipeline Kanban](docs/screenshots/pipeline.png)

### AI Business Analysis Lab
![AI Business Analysis Lab](docs/screenshots/analysis.png)

---

## Features

- **Live Dashboard (`/`)**: Tracks total prospects, researched leads, contacted leads, replies (with reply rate %), qualified leads, calls booked, and deals won — all calculated live from SQLite via Prisma. Includes stage distribution bars, urgent follow-ups, industry/service breakdowns, and recent activity.
- **Prospect Management (`/prospects`)**: Full CRUD (add, edit, delete, search, filter by status/industry/service/channel) across company name, website, industry, city, contact name, role, LinkedIn URL, business observation, identified problem, suggested service, contact channel, outreach status, last contact date, and next follow-up date.
- **Prospect Detail & AI Message Studio (`/prospects/[id]`)**:
  - 10-stage interactive pipeline stepper
  - Business observation, problem hypothesis (explicitly flagged as requiring validation), and proposed service solution
  - Re-runnable **AI Business Analysis**
  - **AI Personalisation Studio**: Generate LinkedIn connection notes (enforced `≤ 300` char limit with live counter), first messages, and follow-ups with tone selection, manual editing, copy-to-clipboard, save draft, and *Mark Manually Sent* (auto-logs activity & schedules follow-up)
  - Full message history and activity timeline
- **10-Stage Outreach Pipeline (`/pipeline`)**: Interactive Kanban board (`New → Researched → Ready to Contact → Contacted → Replied → Qualified → Meeting Booked → Proposal → Won / Lost`) supporting both drag-and-drop and accessible dropdown stage changes.
- **Follow-Up Manager (`/follow-ups`)**: Buckets leads into **Overdue**, **Due Today**, and **Upcoming** with one-click actions to record a response or reschedule the next step.
- **AI Business Analysis Lab (`/analysis`)**: Paste any manually entered company observation to identify operational problem hypotheses, reasoning, a discovery question, and the best-fit automation or digital service:
  - Website & App Development
  - Workflow Agent Automation
  - Social Media Content Automation
  - LinkedIn Automation & Outreach
  - AI Chatbots
  - Cold Call AI Agent
  - Payment Follow-Up Agent
- **CSV Import & Export (`/import-export`)**: Download a sample CSV template, upload or paste CSV rows, run **dry-run validation** (showing valid rows, duplicate warnings, and row-level Zod errors), commit imports, and export all tracked prospects as RFC-4180 CSV.
- **Seeded Sample Data**: Includes 10 realistic **fictional** Indian businesses across Clinics, Education, Real Estate, D2C, and Professional Services — clearly badged as `Fictional Example`.
- **Zero-Key Demo Mode**: Works completely offline without an API key using deterministic templates and keyword-based heuristic analysis. Plug in any OpenAI-compatible API key via `.env` to enable Live AI mode.

---

## Architecture

```mermaid
flowchart LR
  User["BDR / Sales Rep (Browser)"] --> UI["Next.js App Router UI\n(Dashboard, Prospects, Pipeline,\nFollow-Ups, AI Analysis, CSV)"]
  UI --> API["Next.js API Route Handlers\n(Zod Validation)"]
  API --> DB[("SQLite Database\nvia Prisma ORM\n(Prospect, Message, Activity)")]
  API --> CSV["CSV Engine\n(PapaParse + Zod)"]
  API --> AI["AI Orchestrator (src/lib/ai.ts)"]
  AI -->|"AI_API_KEY set"| LLM["OpenAI-Compatible API"]
  AI -->|"No key / fallback"| Mock["Deterministic Demo Mode\n(Templates + Heuristics)"]
  UI -.->|"Manual review & copy only"| LI["LinkedIn\n(User sends manually)"]
```

### How the Key Subsystems Work

1. **Database Layer (`prisma/schema.prisma`, `src/lib/prisma.ts`)**:
   - Uses **SQLite** for simple zero-infra local persistence with three normalized models: `Prospect`, `Message`, and `Activity`.
   - `Message` and `Activity` cascade-delete when a parent `Prospect` is removed, keeping referential integrity clean.
   - A singleton `PrismaClient` prevents connection exhaustion during Next.js hot reloads.

2. **AI Message Generator & Business Analyzer (`src/lib/ai.ts`)**:
   - Checks for `AI_API_KEY` (plus optional `AI_BASE_URL` and `AI_MODEL`).
   - When configured, sends a structured prompt to `/chat/completions` with a 15s timeout and falls back gracefully if the provider fails or returns invalid JSON.
   - Without an API key, runs deterministic **Demo Mode** — producing non-spammy, context-aware messages and mapping observations to the 7 supported services with explicit hypothesis language.
   - LinkedIn connection notes are strictly capped at `300` characters.

3. **Prospect Pipeline & Metrics (`src/lib/metrics.ts`, `/api/prospects/[id]`)**:
   - All dashboard KPIs are computed directly from stored SQLite records using pure helper functions (`calculateDashboardMetrics`).
   - Changing a prospect's status (via Kanban drag-and-drop, dropdown, detail stepper, or follow-up modal) atomically persists the change and appends an audit entry to `Activity`.

---

## Tech Stack

- **Framework**: Next.js (App Router), TypeScript
- **Styling**: Tailwind CSS
- **Database**: SQLite + Prisma ORM v6
- **Validation**: Zod
- **CSV**: PapaParse
- **Icons**: Lucide React
- **AI Integration**: Configurable OpenAI-compatible REST API with automatic Demo Mode fallback

---

## Setup Instructions

### 1. Clone & install dependencies

```bash
git clone https://github.com/faheemframes/outreach-crm.git
cd outreach-crm
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

By default, `DATABASE_URL="file:./dev.db"` and `AI_API_KEY=""` (Demo Mode enabled).
To enable Live AI mode with OpenAI (or any compatible provider like Groq, OpenRouter, or Ollama), update:

```env
AI_API_KEY="your-api-key"
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
SENDER_NAME="Your Name"
SENDER_ROLE="Business Development"
SENDER_COMPANY="Your Agency"
```

### 3. Run database migrations & seed sample data

```bash
npx prisma migrate dev
npm run db:seed
```

The seed script is **idempotent** — running it again skips existing sample records.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests (`tsx --test tests/*.test.ts`) |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed 10 fictional Indian demo businesses |
| `npm run db:studio` | Open Prisma Studio database viewer |

---

## Project Structure

```text
outreach-crm/
├── docs/
│   └── screenshots/           # Rendered frontend UI previews
├── prisma/
│   ├── schema.prisma          # SQLite schema (Prospect, Message, Activity)
│   ├── migrations/            # Prisma SQL migrations
│   └── seed.ts                # Idempotent seed for 10 fictional businesses
├── public/
│   └── sample-prospects.csv   # Downloadable CSV import template
├── src/
│   ├── app/
│   │   ├── api/               # REST route handlers (prospects, CSV, AI, dashboard)
│   │   ├── analysis/          # AI Business Analysis Lab page
│   │   ├── follow-ups/        # Follow-Up Manager page
│   │   ├── import-export/     # CSV Import & Export page
│   │   ├── pipeline/          # 10-stage Kanban Pipeline Board
│   │   ├── prospects/         # Prospect table + [id] detail & AI Studio
│   │   └── page.tsx           # Live Dashboard
│   ├── components/            # AppShell, StatusBadge, ProspectFormModal
│   └── lib/                   # constants, prisma, validation, metrics, csv, ai, utils
├── tests/
│   └── core.test.ts           # Unit tests for metrics, CSV, AI mock, follow-ups
├── .env.example               # Safe environment variable template
└── README.md
```

---

## Security & Compliance Notes

- `.env` and local SQLite `*.db` files are gitignored so secrets and local prospect data are never committed.
- No LinkedIn credentials, cookies, tokens, or automated scraping libraries exist anywhere in the codebase.
- All seeded Indian business names and profiles are explicitly marked `isFictional: true` and labelled **Fictional Example** in the UI.
