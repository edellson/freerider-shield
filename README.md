# FreeRider Shield: Proof-of-Contribution Ledger for Academic Group Work

- **Event:** STACK 2026 by GDGoC ITB (Phase 1 — Semifinal Interactive Prototype)
- **Selected Case:** Case 1 — Smarter Campus and Learning
- **Language:** 100% English

---

## 1. Overview & 3-Layer Verification Engine

University group assignments routinely suffer from free-riding (*social loafing*), leaving 1–2 diligent students to shoulder the workload while inactive peers receive identical group grades. Traditional task trackers only record status without verifying substance, Google Docs revision histories create auditing overload for lecturers, and conventional peer reviews fail due to friendship collusion and last-minute text dumping.

**FreeRider Shield** resolves this with a **3-Layer Verification Engine** that synthesizes individual effort into a 1-page **Verified Contribution Receipt** lecturers can audit in under two minutes:

1. **Layer 1 — Dynamic Milestones & Formal Task Takeover:** Breaks reports into weighted chapters (summing to 100%) and lets teammates formally claim overdue tasks along with credit weight, appending a chained SHA-256 entry to the Immutable Activity Log.
2. **Layer 2A — Draft Workspace & Net Text Survival:** Displays per-author text provenance across all chapters, tracks surviving word share across revisions, and flags last-minute copy-paste dumping.
3. **Layer 2B — Blind Constant-Sum Peer Token Split:** Enforces a fixed 100-token peer allocation (no self-allocation) with mandatory written evidence whenever any teammate receives fewer than 15 tokens.
4. **Layer 3 — 90-Second Comprehension Gate:** A distraction-free 90-second conceptual check with active clipboard copy/paste blocking and live typing-cadence telemetry to confirm genuine authorship.
5. **Output — 1-Page Lecturer Verification Receipt:** Interactive Group Base Score slider, Before vs. After Takeover preview, dashed baseline score chart, transparent formula footnote, vector QR block, and `@media print` A4 PDF export.

---

## 2. Local Setup & Verification Commands

Requires **Node.js 20+** (verified on Node.js 24):

```bash
cd freerider-shield

# Install dependencies
npm install

# Run deterministic unit tests (scoring benchmarks + SHA-256 chain)
npm test

# Run local development server (offline-ready, zero API keys required)
npm run dev

# Run production build & static checks
npx tsc --noEmit && npm run lint && npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Click **Reset Demo State** in the sidebar at any time to restore the initial pre-takeover synthetic coursework state.

---

## 3. Feature Status Transparency (STACK 2026 Compliance)

In accordance with STACK 2026 competition rules, completed Phase 1 interactive functionality is explicitly separated from simulated elements and tasks reserved for later phases:

| Capability | Phase | Status |
| :--- | :---: | :--- |
| **5-View Responsive Web App (Next.js 16 + React 19 + TS + Tailwind v4)** | Phase 1 (Semifinal) | **Completed** — Full client-side interactive prototype |
| **Unified Reactive Ledger State (`LedgerContext`) & Real-Time Recalculation** | Phase 1 (Semifinal) | **Completed** — All 5 views stay mathematically synchronized |
| **Formal Task Takeover Modal & Chained SHA-256 Activity Log** | Phase 1 (Semifinal) | **Completed** — Deterministic FIPS 180-4 SHA-256 hashing |
| **Deterministic Scoring, Weight Presets & 4-Scenario Stress Tests (`scoring.ts`)** | Phase 1 (Semifinal) | **Completed** — Covered by 7 automated unit tests (`npm test`) |
| **Interactive 4-Chapter Draft Workspace & Simulated Revision Diff** | Phase 1 (Semifinal) | **Simulated Diff** — Live `diff-match-patch` engine planned for Phase 2 |
| **Blind 100-Token Split with Generic `< 15` Justification Rule** | Phase 1 (Semifinal) | **Completed (Client State)** — Pre-seeded teammate pool (`300` base tokens) |
| **90-Second Comprehension Gate (Timer, Anti-Paste, Live CPM)** | Phase 1 (Semifinal) | **Simulated Questions** — Live LLM synthesis reserved for Final Day |
| **1-Page Printable Lecturer Receipt (`@media print`) & Dynamic SVG QR** | Phase 1 (Semifinal) | **Completed (Demo QR)** — Public `/verify/[receiptId]` reserved for Final Day |
| **PostgreSQL / Prisma Persistence & Demo Role Switcher** | Phase 2 (Improvement) | **Planned** — Schema mapped 1:1 to `src/types/ledger.ts` |
| **Live Server-Side LLM Route (`/api/comprehension/generate`)** | Phase 3 (Final Day) | **Reserved for Final Day Build Session** |
| **Public Hash Verification Endpoint (`/verify/[receiptId]`)** | Phase 3 (Final Day) | **Reserved for Final Day Build Session** |

---

## 4. Environment Variables & Security

No secrets or API keys are hardcoded or required for Phase 1. See `.env.local.example` for Phase 2/3 configuration placeholders (`DATABASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `NEXT_PUBLIC_APP_URL`). All `.env*` files are excluded via `.gitignore`.

---

## 5. STACK 2026 Material AI Assistance Disclosure

In full compliance with the STACK 2026 Handbook on technology and AI usage:

- **Tools Used:** Antigravity IDE (Gemini coding agent) guided by workspace engineering, design-system, testing, and STACK 2026 compliance skills in `.agents/skills/`.
- **Role & Scope:** Assisted with Next.js 16 / TypeScript component architecture, Tailwind CSS styling, unit test scaffolding, and verification workflows.
- **Team Responsibility & Verification:** All product specifications, 3-Layer verification workflows, deterministic scoring formulas, compliance boundaries, and end-to-end testing were reviewed, audited, and verified by the team.
