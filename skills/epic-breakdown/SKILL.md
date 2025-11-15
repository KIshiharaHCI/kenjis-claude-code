---
name: epic-breakdown
description: Break down PRD into epics - large bodies of work (1-2 weeks each). Use when you have a PRD and need to create epic-level planning documents.
allowed-tools: Read, Write, Grep, Glob
---

# Epic Breakdown Skill

## When to Use This Skill

Use this skill when:
- You have a completed PRD (docs/prd.md)
- You need to break down the PRD into epic-level work items
- User asks to "create epics" or "break down the PRD"
- No epic files exist yet in docs/epics/

## What This Skill Does

Reads the PRD and generates individual epic files in `docs/epics/` directory. Each epic represents a large body of work (typically 1-2 weeks of development) that contributes to the overall product vision.

## Workflow

### Step 1: Read PRD
```markdown
1. Read docs/prd.md
2. Understand product vision, goals, and features
3. Identify major functional areas or capabilities
```

### Step 2: Identify Epics
```markdown
Epics are typically organized by:
- Major features (e.g., "Voice Agent Integration")
- Technical capabilities (e.g., "Calendar Synchronization")
- User journeys (e.g., "Salon Onboarding")
- System components (e.g., "Billing & Credits")

Guidelines:
- Each epic should be 1-2 weeks of work
- Epics should have clear business value
- Epics should be relatively independent
- Aim for 5-10 epics for an MVP
```

### Step 3: Create Epic Files
```markdown
For each epic, create file: docs/epics/epic-{id}-{name}.md

Example filenames:
- docs/epics/epic-e1-telephony.md
- docs/epics/epic-e2-calendar-sync.md
- docs/epics/epic-e3-email-parsing.md
```

### Step 4: Epic File Structure

Each epic file should contain:

```markdown
# Epic E{X} — {Epic Name}

**Ziel:** (Goal)
{1-2 sentence description of what this epic achieves}

**Geschäftlicher Nutzen:** (Business Value)
{Why this epic matters for the business}

**In Scope**
- Feature 1
- Feature 2
- Feature 3

**Done When**
- Acceptance criterion 1
- Acceptance criterion 2
- Acceptance criterion 3

**Kern-Stories** (Core Stories)
- **E{X}-S1:** {Story 1 name}
- **E{X}-S2:** {Story 2 name}
- **E{X}-S3:** {Story 3 name}

**Abhängigkeiten:** (Dependencies)
{Other epics this depends on}

**Risiken:** (Risks)
{Potential issues or blockers}

**Nicht-Ziele:** (Out of Scope)
{What this epic explicitly does NOT include}
```

### Step 5: Maintain Epic Index

Create or update `docs/epics/README.md`:

```markdown
# Epic Overview

## MVP Epics

1. **[Epic E1 — Telephony](./epic-e1-telephony.md)**
   - Voice bridge with Twilio and Retell.ai
   - Status: Not Started
   - Stories: 0/2

2. **[Epic E2 — Calendar Sync](./epic-e2-calendar-sync.md)**
   - Bidirectional calendar synchronization
   - Status: Not Started
   - Stories: 0/3

...
```

## German Language Note

As per CLAUDE.md, use German for all user-facing content:
- Epic titles in German
- Section headers in German (with English translations in parentheses)
- Descriptions in German
- Technical terms can remain in English when standard (e.g., "API", "webhook")

## Example Epic File

```markdown
# Epic E1 — Telefonie & Voice Bridge

**Ziel:**
Verpasste Anrufe sollen automatisch vom KI-Voice-Agent übernommen werden, sobald die 10-Sekunden-Weiterleitung aktiv wird.

**Geschäftlicher Nutzen:**
Keine verlorenen Buchungsanfragen; nahtlose Anrufübergabe; keine Komplexität für den Salon.

**In Scope**
- Pro Salon eine Twilio-DID (deutsche Nummer)
- Salon konfiguriert Carrier-Weiterleitung nach 10 Sekunden
- Twilio nutzt SIP Trunking → Retell.ai Voice Agent
- Health-Checks und Failover zu Hauptnummer bei Störungen

**Done When**
- Weiterleitung nach 10 Sek. → Twilio Bridge → Retell funktioniert stabil
- Bei Retell-Ausfall erfolgt Rückruf auf Salon-Hauptnummer
- Logs enthalten eindeutige Call-IDs

**Kern-Stories**
- **E1-S1:** Carrier-Forward → Twilio → SIP-Bridge → Retell
- **E1-S2:** Health-Check + Fallback-Routing + Audit-Log

**Abhängigkeiten:** Epic E6 (Billing - Guthabenlogik)
**Risiken:** Falsche Carrier-Konfiguration; SIP-Timeouts
**Nicht-Ziele:** IVR-Menüs, Call-Recording
```

## Output

After running this skill, you should have:
- ✅ Multiple epic files in `docs/epics/`
- ✅ Each epic clearly defined with scope, stories, dependencies
- ✅ Epic index file (`docs/epics/README.md`)
- ✅ User understands what each epic accomplishes

## Next Step

After creating epics, user should:
1. Select an epic to start with
2. Run `/story-breakdown` skill to break that epic into stories
