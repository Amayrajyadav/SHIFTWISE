# SHIFTWISE

> **A Voice-First Operational Memory System for Small Restaurants in India.**

---

## Overview

In the fast-paced environment of small and mid-sized restaurants, critical operational updates (equipment glitches, inventory shortages, guest requests, maintenance flags) are usually communicated hurriedly by word of mouth. When shifts change, crucial context evaporates, leading to spoiled ingredients, unresolved equipment failures, customer complaints, and finger-pointing.

**SHIFTWISE** solves this by acting as an operational memory system:
1. **Captures spoken operational updates** directly on the floor using voice in English (`en-IN`), Hindi (`hi-IN`), or Telugu (`te-IN`).
2. **Two-Stage Processing Workflow**: First analyzes and extracts structured preview data without creating records; only creates a database record upon explicit employee review and confirmation.
3. **Conversational Memory Retrieval**: Allows employees working subsequent shifts to ask natural-language questions (via microphone or text) and receive factual, context-aware answers backed strictly by verified records.
4. **Source Attribution & Zero Hallucination**: Every answer explicitly links to the source operational record(s) with verbatim quotes; never hallucinates or assumes resolution without a recorded update.
5. **Preserves 100% of the verbatim spoken transcript** alongside structured categorizations (kitchen, inventory, maintenance, front of house, staff).
6. **Maintains complete record histories** and immutable audit logs.
7. **Enables seamless shift handovers** between incoming and outgoing shift supervisors with verified, pending operational records.

---

## Core Engineering Principles

1. **Correctness takes priority over feature quantity**: Every state change is validated, previewed, and audited.
2. **Voice is the primary interaction method**: Prominent voice recording console with Web Speech recognition, editable transcripts, and SpeechSynthesis audio confirmations.
3. **Never fabricate operational information**: Strict, deterministic extraction; unknown or missing fields are represented as `None` or `"unknown"` rather than guessed.
4. **Preserve original transcripts & histories**: Raw audio transcripts are immutably stored in the database.
5. **Two-Stage Analysis & Confirmation**: Stage A analyzes speech without DB persistence; Stage B allows editing and requires explicit confirmation before saving.
6. **Zero unnecessary dependencies / external services**: Runs completely offline without paid APIs, credit cards, or external cloud subscriptions.
7. **Never pretend an unavailable integration is functional**: Unambiguous status indicators, language detection guards, and a dedicated text input fallback.

---

## Architecture & Technology Stack

### Frontend
- **Framework**: React 19 + TypeScript
- **Tooling**: Vite + Tailwind CSS v4
- **Icons**: Lucide React
- **Voice APIs**:
  - Browser **Web Speech API** (`webkitSpeechRecognition` / `SpeechRecognition`) supporting:
    - English (India): `en-IN`
    - Hindi: `hi-IN`
    - Telugu: `te-IN`
  - Browser **SpeechSynthesis** for spoken response confirmations with replay capability
  - Clearly labelled manual text fallback for noisy environments or unsupported devices

### Backend
- **Framework**: Python FastAPI
- **Data Validation & Settings**: Pydantic v2 & Pydantic-Settings
- **Database ORM**: SQLAlchemy 2.0
- **Database Engine**: SQLite 3 (zero configuration, persistent file-based or volume-backed)
- **Natural Language Parsing**: Deterministic Indian restaurant domain parser (`VoiceParserService`) extracting:
  - Operational issue / headline
  - Category (*kitchen, inventory, maintenance, front of house, staff, general*)
  - Table number / location (*e.g., Table 4, Prep Area*)
  - Order / affected item (*e.g., Deep Freezer 2 Gasket, Biryani boxes*)
  - Quantity (*e.g., 15 boxes, 2 units*)
  - Reason / symptoms (*e.g., gasket loose, low pressure, leaking*)
  - Supplier or responsible person (*e.g., Chef Manoj, Technician, Metro Packaging*)
  - Priority (*urgent, high, medium, low*)
  - Shift association & logged by
  - Clarification / ambiguity detection

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Root service health probe |
| `GET` | `/api/v1/health` | Backend and SQLite database status |
| `POST` | `/api/v1/voice/query` | **Conversational Retrieval**: Natural language Q&A against operational memory with source attribution |
| `POST` | `/api/v1/voice/analyze` | **Stage A**: Analyzes spoken transcript into structured preview without saving |
| `POST` | `/api/v1/voice/confirm` | **Stage B**: Explicit confirmation; creates and commits record in SQLite |
| `POST` | `/api/v1/voice/process` | Backward-compatible single-step voice endpoint |
| `GET` | `/api/v1/entries/search` | Full-text and structured parameter search across operational memory |
| `GET` | `/api/v1/entries` | Filterable operational memory records (status, priority, category, shift) |
| `POST` | `/api/v1/entries/{id}/resolve` | Formally resolves an open issue with resolution notes |
| `POST` | `/api/v1/handovers/briefing` | **Intelligent Shift Briefing (Milestone 4)**: Synthesizes voice-accessible handover briefing from memory records |
| `GET` | `/api/v1/handovers/briefing` | GET accessor for shift briefing by incoming shift |
| `GET` | `/api/v1/handovers/current-summary` | Live summary of pending records for shift handover |
| `POST` | `/api/v1/handovers` | Records official shift handover between leads |
| `GET` | `/api/v1/activities` | Immutable operational audit trail |

---

## Intelligent Shift Handover Briefing Engine (Milestone 4)

The shift handover engine empowers incoming restaurant leads to immediately understand pending issues from preceding operations:
- **Shift-Aware Sequencing**: Supports `morning`, `afternoon`, `evening`, and `night` shifts using a consistent 4-shift cyclic predecessor sequence.
- **Categorized Issue Clusters**:
  - `pending_orders`: Delayed customer orders, table food issues, and dish preparation blocks.
  - `kitchen_equipment`: Burner, tandoor, deep freezer, exhaust, and refrigeration flags.
  - `supplier_delivery`: Vendor shortages, packaging delays, and raw inventory alerts.
  - `customer_front_of_house`: POS printer jams, billing counter issues, and dining room notes.
  - `carried_forward`: Lingering unresolved issues originating prior to the immediate previous shift.
  - `recently_resolved`: Contextual list of recently resolved operational records.
- **Voice Accessibility**: Natural-language spoken briefing paragraph rendered via browser `SpeechSynthesis` with read aloud, stop, and replay controls, backed by 100% text fallback.
- **In-Cockpit Resolution**: Direct quick-action buttons on each briefing card allowing incoming staff to resolve issues directly through the verified resolution modal without losing briefing context.
- **Strict Read-Only Guarantee**: Briefing generation performs zero database writes, zero status mutations, and zero synthetic hallucinations.

---

## Conversational Retrieval Engine (Milestone 3)

The conversational retrieval engine enables incoming shift staff to query institutional memory:
- **Deterministic Intent & Entity Extraction (`QueryIntentParser`)**: Extracts query intent (`pending_inquiry`, `status_check`, `item_inquiry`, `person_inquiry`, `history_inquiry`), temporal/shift bounds (`previous_shift`, `morning`, `evening`), entity filters (tables, items, categories, staff names), and status filters without relying on non-deterministic external LLMs.
- **Contextual Synthesis (`RetrievalService`)**: Generates accurate, concise spoken answers that distinguish between verified records, unresolved problems, and resolved history. If no matching record is found, it explicitly responds: *"I couldn't find a matching operational update in memory."*
- **Source Attribution**: Returns matched operational records with verbatim transcripts, reporting employee, shift, and direct UI links to inspect or resolve the original record.
- **Zero Hallucination Guarantee**: Retrieval is strictly read-only, deterministic, and never presumes an issue is resolved without an explicit database record update.

---

---

## Prerequisites

- **Python**: 3.10+ (tested with Python 3.12 / 3.14)
- **Node.js**: 18+ (tested with Node 20 / 22 / 24) and npm
- **Docker & Docker Compose** (Optional for containerized deployment)
- Modern web browser (Chrome, Edge, or Safari recommended for Web Speech recognition and SpeechSynthesis)

---

## Environment Configuration

SHIFTWISE starts **completely out-of-the-box with safe default configuration**.
- **No paid API keys, external LLMs, or cloud subscriptions are required.**
- The application automatically initializes its SQLite schema and database tables upon startup.
- An example environment configuration is provided in [`.env.example`](file:///d:/SHIFTWISE/.env.example).

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `8000` | Backend server port |
| `HOST` | `0.0.0.0` | Backend bind host |
| `DATABASE_URL` | `sqlite:///./shiftwise.db` | SQLAlchemy SQLite database path |
| `VITE_API_BASE_URL` | `/api/v1` | Frontend API reverse-proxy / base path |

---

## Installation & Execution

### Option A: Running with Docker Compose (Recommended for Judges)

If Docker is installed on your evaluation environment:
```bash
docker compose up --build
```
- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000) (also exposed on port 5173)
- **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Persistent Volume**: Persistent SQLite database is stored in the Docker volume `shiftwise-data` mounted at `/data/shiftwise.db` ensuring zero data loss across container restarts.

To stop the containers:
```bash
docker compose down
```

### Option B: Running Locally (Development Mode)

#### 1. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Running Automated Tests

Run the complete backend test suite (42 automated tests covering health checks, operational entries, two-stage voice capture, confirmation persistence, transcript preservation, ambiguity detection, Hindi/Telugu vocabulary, shift sequence logic, conversational memory retrieval with source attribution, and intelligent shift handover briefings):
```bash
$env:PYTHONPATH='backend'; python -m pytest backend/tests -v
```

Verify frontend TypeScript compilation and bundling:
```bash
cd frontend
npm run build
```

---

## Troubleshooting

1. **Port 8000 or 5173 already in use**:
   - Check if an existing background process is running:
     - Windows: `Get-NetTCPConnection -LocalPort 8000, 5173`
     - Linux/macOS: `lsof -i :8000,5173`
   - Terminate the conflicting process or change `PORT` in the configuration.
2. **Browser Microphone / Speech Recognition Warning**:
   - Web Speech API (`SpeechRecognition`) requires microphone permissions in Chrome or Edge.
   - If evaluated in a sandboxed, headless, or firewalled environment without speech network connectivity, the browser will surface an informative banner (`Speech recognition error: network`). In such cases, use the **Clearly Labelled Text Input Fallback** which executes the exact same deterministic parsing and two-stage review pipeline.
3. **Audio Playback in Unattended Environments**:
   - If browser autoplay policies block initial speech playback, click the **"Read Aloud"** or **"Replay"** button. The complete verbatim text transcript of the briefing is always rendered in the callout box for 100% text accessibility.

---

## Known Limitations

1. **Indic Native Script Keyword Parsing**: While Hindi (Devanagari) and Telugu native script transcripts are preserved 100% verbatim in database records and search queries, domain tokenization (e.g. recognizing specific Indian dish names or table numbers) is optimized for Indian English phonetic terminology.
2. **Compound Conjunction Queries**: Queries joining two disparate questions into a single sentence (e.g., *"Did the chicken arrive and also what is the AC technician's phone number?"*) will match against the primary detected entity.
3. **Headless Docker Speech Support**: Running in a headless server environment without audio output devices relies on the verbatim text briefing interface.
