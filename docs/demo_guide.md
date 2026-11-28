# SHIFTWISE 3-Minute Demonstration Guide

This guide outlines the recommended sequence for demonstrating SHIFTWISE to hackathon evaluators.

---

## Act 1: The Restaurant Operational Problem (0:00 – 0:30)

- **Opening Hook**:
  > *"In busy restaurants across India, critical operational updates are shouted across the kitchen during rush: 'Table 4 biryani delayed', 'Freezer 2 gasket loose'. By the time the next shift arrives, verbal context has evaporated. The result? Spoiled stock, customer complaints, and finger-pointing."*
- **Introduction**:
  > *"SHIFTWISE is a voice-first operational memory system that captures, structures, and carries institutional memory across shift transitions."*
- **Visual**: Show the dashboard, active shift pill (`Evening Shift`), and `Engine Ready` health indicator.

---

## Act 2: Spoken Update & Two-Stage Safety (0:30 – 1:00)

- **Action**: Click **Voice Assistant** $\rightarrow$ switch to **Record New Shift Note**.
- **Action**: Speak or type:
  > *"Table 4 has two biryanis pending because the chicken delivery has not arrived."*
- **Action**: Click **Analyze Operational Note** (Stage A).
- **Key Talking Point**:
  > *"Notice the yellow warning banner: Zero database writes have occurred. The system extracted Table 4, Kitchen category, Chicken Biryani, 2 biryanis quantity, and the delay reason deterministically without calling a paid external LLM."*
- **Action**: Click **Confirm & Save to Memory** (Stage B).
- **Visual**: Show immediate confirmation with assigned Record ID, and show the item listed in **Operational Memory**.

---

## Act 3: Conversational Memory Retrieval (1:00 – 1:30)

- **Scenario**: The incoming evening lead arrives on shift and queries memory.
- **Action**: Switch to **Ask Operational Memory**.
- **Action**: Ask:
  > *"What is pending at Table 4?"*
- **Key Talking Point**:
  > *"The system answers factually citing the pending order and immediately displays the source attribution card with the verbatim transcript. Zero hallucinations: if a record doesn't exist, it explicitly tells you."*

---

## Act 4: Intelligent Shift Handover Briefing (1:30 – 2:15)

- **Action**: Navigate to **Shift Handover**.
- **Action**: Select incoming shift: **Evening Shift**. Point out the sequence pill: `Afternoon → Evening`.
- **Action**: Click **Read Aloud** on the Voice-Accessible Briefing player.
- **Audio Output**: Allow browser SpeechSynthesis to read the natural-language overview.
- **Key Talking Point**:
  > *"The Cockpit categorized the issue automatically into Pending Orders, Equipment Alerts, and Inventory Shortages. Even in noisy kitchens, the complete briefing transcript is right here as text."*

---

## Act 5: In-Cockpit Issue Resolution (2:15 – 2:45)

- **Action**: On the Table 4 card in the briefing, click **Resolve in Cockpit**.
- **Action**: Enter resolution notes:
  > *"Chicken delivery arrived at 2:30 PM, biryanis cooked and served."*
- **Action**: Click **Confirm Resolution**.
- **Key Talking Point**:
  > *"The record turns green 'Resolved', and the handover briefing counters immediately auto-refresh!"*
- **Action**: Return to Voice Assistant $\rightarrow$ ask:
  > *"Is Table 4's order ready?"*
- **Visual**: System confirms: *"Yes, Table 4 has two biryanis pending was resolved by Kitchen Lead Manoj..."*

---

## Act 6: Architecture & Closing (2:45 – 3:00)

- **Closing**:
  > *"SHIFTWISE is powered by FastAPI, SQLite, React, and TypeScript. No paid API keys, no external cloud dependencies, and zero synthetic hallucinations. Thank you."*
