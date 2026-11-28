# SHIFTWISE Technical Architecture

## System Overview

SHIFTWISE is a voice-first operational memory system for restaurant teams. It replaces chaotic verbal handovers with verifiable, structured, and voice-accessible operational records.

```
                  ┌──────────────────────────────────────────────┐
                  │          Browser Client (SPA)                │
                  │   React 19 + TypeScript + Vite + Tailwind    │
                  └──────────────┬───────────────────────────────┘
                                 │
           ┌─────────────────────┼─────────────────────┐
           │ (Voice Recording)   │ (Audio Playback)    │ (REST API)
           ▼                     ▼                     ▼
    ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
    │  Web Speech  │      │    Speech    │      │  Nginx / Dev │
    │     API      │      │  Synthesis   │      │ Reverse Proxy│
    └──────────────┘      └──────────────┘      └──────┬───────┘
                                                       │
                                                       ▼
                                      ┌────────────────────────────────┐
                                      │      FastAPI Backend Engine    │
                                      │  (Python 3.12 / Pydantic v2)   │
                                      └────────────────┬───────────────┘
                                                       │
                     ┌───────────────────┬─────────────┴─────┬───────────────────┐
                     ▼                   ▼                   ▼                   ▼
             ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
             │ VoiceParser  │    │ QueryIntent  │    │  Retrieval   │    │   Briefing   │
             │   Service    │    │    Parser    │    │   Service    │    │   Service    │
             └──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
                     │                   │                   │                   │
                     └───────────────────┴─────────────┬─────┴───────────────────┘
                                                       │ SQLAlchemy 2.0 ORM
                                                       ▼
                                      ┌────────────────────────────────┐
                                      │   SQLite Persistent Database   │
                                      │  (zero-mutation query engines) │
                                      └────────────────────────────────┘
```

## Core Modules

### 1. Two-Stage Voice Capture Engine
- **Stage A (Analyze)**: Parses audio or typed transcripts using deterministic regex and domain dictionary matching (`VoiceParserService`). Returns extracted attributes (Headline, Category, Location, Affected Item, Quantity, Reason, Reporter, Priority) without writing to the database.
- **Stage B (Confirm)**: Allows staff to review or edit fields before explicitly approving persistence. Guarantees 100% preservation of the verbatim transcript in `operational_entries`.

### 2. Deterministic Query & 4-Shift Sequence Engine (`QueryIntentParser`)
- Extracts intent (`pending_inquiry`, `status_check`, `item_inquiry`, `person_inquiry`, `history_inquiry`).
- Enforces consistent cyclical 4-shift transition logic:
  $$\text{morning} \leftarrow \text{night} \leftarrow \text{evening} \leftarrow \text{afternoon} \leftarrow \text{morning}$$
- Identifies entity filters (`location`, `affected_item`, `category`, `status`, `reporter`).
- Flags ambiguity and generates clarification questions when entities or shifts are ambiguous.

### 3. Factual Retrieval Service (`RetrievalService`)
- Strictly read-only: executes zero database writes.
- Distinguishes between verified open issues, historical resolutions, and missing records.
- Guarantees zero synthetic hallucinations.

### 4. Intelligent Shift Handover Briefing Engine (`BriefingService`)
- Automatically clusters operational updates into actionable operational groups:
  - `pending_orders`: Delayed customer orders, table food issues.
  - `kitchen_equipment`: Burner, tandoor, deep freezer, exhaust, and refrigeration flags.
  - `supplier_delivery`: Vendor shortages, packaging delays, and raw inventory alerts.
  - `customer_front_of_house`: POS printer jams, billing counter issues, and dining room notes.
  - `carried_forward`: Lingering unresolved issues originating prior to the immediate previous shift.
  - `recently_resolved`: Contextual list of recently resolved records.
- Synthesizes concise natural-language audio scripts for browser `SpeechSynthesis`.
