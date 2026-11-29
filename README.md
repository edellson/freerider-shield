<p align="center">
  <img src="./public/freerider-logo.svg" alt="FreeRider Shield Logo" width="84" height="84" />
</p>

<h1 align="center">FreeRider Shield</h1>
<p align="center">
  <strong>Proof-of-Contribution Ledger for Academic Group Work</strong><br />
  STACK 2026 by GDGoC ITB · Case 1: Smarter Campus and Learning · Phase 1 Interactive Prototype
</p>

<p align="center">
  <a href="https://freerider-shield.vercel.app"><strong>Live Prototype (Vercel)</strong></a> ·
  <a href="#2-local-setup--verification-commands">Local Setup</a> ·
  <a href="#3-feature-status-transparency-stack-2026-compliance">Phase 1 / 2 / 3 Scope</a> ·
  <a href="#5-stack-2026-material-ai-assistance-disclosure">AI Disclosure</a>
</p>

---

## Team Identity

- **Team Name:** `ngedadak banget weh`
- **Institution:** Universitas Pendidikan Indonesia (UPI)
- **Live Prototype:** [https://freerider-shield.vercel.app](https://freerider-shield.vercel.app)
- **Repository:** [https://github.com/edellson/freerider-shield](https://github.com/edellson/freerider-shield)
- **Language:** 100% English

| Member | Student ID (NIM) | Role |
| :--- | :--- | :--- |
| **Sahra Raditiya Fadillah** | `2404814` | Team Leader, Product & Architecture |
| **Dhafa Andika Dwi Putra** | `2405539` | Frontend & State Engineer |
| **Ibnu Sina Maulana** | `2409035` | UI/UX & Validation Lead |
| **Galih Reyziq Alhafitz** | `2401256` | Backend & Integrity Engineer |

---

## 1. Overview & 3-Layer Verification Engine

University group assignments routinely suffer from free-riding (*social loafing*), leaving 1–2 diligent students to shoulder the workload while inactive peers receive identical group grades. Traditional task trackers only record checkboxes without verifying substance, unstructured document histories create auditing overload for lecturers, and standard peer reviews fail from friendship collusion and last-minute text dumping.

**FreeRider Shield** replaces guesswork with a **3-Layer Proof-of-Contribution Ledger** that synthesizes individual effort across **6 live Next.js routes** into a 1-page **Verified Contribution Receipt** lecturers can audit in under two minutes:

1. **Layer 1 — Dynamic Milestones & Formal Task Takeover (`/`):** Breaks reports into weighted chapters (summing to 100%) and lets teammates formally claim overdue milestones along with credit weight (`+30%`), appending a chained FIPS 180-4 SHA-256 entry to the Immutable Activity Log.
2. **Layer 2A — Draft Workspace, Net Text Survival & Supporting Proof Artifacts (`/workspace`):** Displays per-author text provenance across all 4 chapters, computes surviving word share (`Net Text Survival`), flags last-minute copy-paste dumps, and lets teammates attach non-prose proof (file uploads with preview `<= 512 KB` or external links such as GitHub PRs, Figma, Colab, and PDFs) logged directly to the SHA-256 chain.
3. **Layer 2B — Blind Constant-Sum Peer Token Split (`/tokens`):** Enforces a fixed 100-token peer allocation (self-allocation disabled) with mandatory written evidence whenever any teammate receives fewer than 15 tokens.
4. **Layer 3 — Per-Member Milestone-Mapped 90-Second Comprehension Gate (`/comprehension`):** A distraction-free 90-second conceptual check dynamically mapped to the active student's assigned and taken-over chapters, with active clipboard copy/paste blocking and live typing-cadence (CPM) telemetry.
5. **Output — 1-Page Lecturer Verification Receipt (`/receipt`):** Interactive Group Base Score slider, **Written (`35/35/30`) vs. Mixed (`45/20/35`)** weight calibration presets, Before vs. After Takeover preview, expandable per-student **Audit Drawer** (scoring math, attached proof artifacts, and Lecturer Manual Override), JSON audit export, clickable vector QR code, and `@media print` A4 PDF export.
6. **Integrity — Cryptographic Hash Chain Verifier (`/verify/[receiptId]`):** Local cryptographic continuity checker that verifies every chained SHA-256 audit block back to genesis (database-backed public verification scheduled for Final Day).

---

## 2. Local Setup & Verification Commands

Requires **Node.js 20+** (verified on Node.js 24):

```bash
# Install dependencies
npm install

# Run all 10 deterministic unit & stress tests (scoring presets, edge cases, proof artifacts, SHA-256 chain)
npm test

# Run local development server (offline-ready, zero API keys required)
npm run dev

# Run strict TypeScript check, ESLint, and production build
npx tsc --noEmit && npm run lint && npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser (or explore the deployed live app at [https://freerider-shield.vercel.app](https://freerider-shield.vercel.app)). Click **Reset demo** in the top navigation bar at any time to restore the initial synthetic `CS301 Distributed Systems` project state.

---

## 3. Feature Status Transparency (STACK 2026 Compliance)

In accordance with STACK 2026 competition rules, completed Phase 1 interactive functionality is explicitly separated from simulated elements and tasks reserved for Phase 2 and the Final Day build session:

| Capability | Phase | Status |
| :--- | :---: | :--- |
| **6-Route Editorial Web App (Next.js 16 + React 19 + TS + Tailwind v4)** | Phase 1 (Semifinal) | **Completed** — Full client-side interactive prototype live on Vercel |
| **Unified Reactive Ledger State (`LedgerContext`) & Real-Time Recalculation** | Phase 1 (Semifinal) | **Completed** — Persisted locally (`localStorage`); all 6 routes stay synchronized |
| **Formal Task Takeover Modal & Chained SHA-256 Activity Log** | Phase 1 (Semifinal) | **Completed** — Deterministic FIPS 180-4 SHA-256 hash chain |
| **Draft Workspace, Net Text Survival & Supporting Proof Artifacts** | Phase 1 (Semifinal) | **Completed (Local Storage)** — File uploads (`<= 512 KB`) & URL links; cloud S3/R2 planned for Phase 2 |
| **Blind 100-Token Split with Mandatory `< 15` Evidence Rule** | Phase 1 (Semifinal) | **Completed (Client State)** — Pre-seeded teammate pool (`300` base tokens) + live ballot lock |
| **Per-Member Milestone-Mapped 90s Comprehension Gate (Anti-Paste + CPM)** | Phase 1 (Semifinal) | **Simulated Question Bank** — Mapped to each student's chapters; live server-side LLM route reserved for Final Day |
| **Deterministic Scoring, Written/Mixed Presets, Audit Drawer & Override** | Phase 1 (Semifinal) | **Completed** — Verified by **10/10 automated unit & edge-case stress tests** (`npm test`) |
| **1-Page Printable A4 Receipt (`@media print`), JSON Export & Local `/verify/[receiptId]`** | Phase 1 (Semifinal) | **Completed (Local Verifier)** — Public database-backed verification API reserved for Final Day |
| **PostgreSQL / Prisma Persistence, Cloud Object Storage & Classroom Pilot** | Phase 2 (Improvement) | **Planned** — Schema mapped 1:1 to `src/types/ledger.ts`; pilot planned for 4–5 teams (15–20 students) |
| **Live Server-Side Question Generation Route (`/api/comprehension/generate`)** | Phase 3 (Final Day) | **Reserved for Final Day Build Session (Dec 16, 2026)** |
| **Public Database-Backed Hash Verification Endpoint (`/verify/[receiptId]`)** | Phase 3 (Final Day) | **Reserved for Final Day Build Session (Dec 16, 2026)** |

---

## 4. Environment Variables & Security

No secrets or API keys are hardcoded or required for Phase 1. See `.env.local.example` for Phase 2/3 configuration placeholders (`DATABASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `NEXT_PUBLIC_APP_URL`). All `.env*` files are excluded via `.gitignore`.

---

## 5. STACK 2026 Material AI Assistance Disclosure

In full compliance with the STACK 2026 Handbook on technology and AI usage:

- **Tools Used:** Antigravity IDE (Gemini coding agent) guided by workspace engineering, editorial design-system, testing, and STACK 2026 compliance skills in `.agents/skills/`.
- **Role & Scope:** Assisted with Next.js 16 / TypeScript component architecture, Hallmark editorial styling, deterministic unit test scaffolding, Remotion pitch video assembly, and verification workflows.
- **Team Responsibility & Verification:** All product specifications, 3-Layer verification rules, deterministic scoring formulas, compliance boundaries, live narration, and end-to-end testing were reviewed, authored/validated, and verified by Team `ngedadak banget weh`.
