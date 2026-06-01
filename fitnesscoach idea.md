# Hermes AI Fitness Coach — Build Plan v2


---

## What We're Building

A personal fitness coach that runs in Hermes's TUI. It onboards you once, understands your fitness phase and timeline, builds a structured plan with nested milestones, checks in daily, and autonomously adjusts based on how sessions actually go. External context (trips, injuries, events) recalibrates the entire arc.
---
ß
**Launch TUI:**
```bash
hermes --tui
# Resume last session
hermes --tui -c
```

> Node.js ≥ 20 required for TUI. Run `hermes doctor` to verify.

---

## Prerequisites & Installation. check for installs and config before building the app

### 1. Hermes Agent
```bash
curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash
source ~/.bashrc  # or ~/.zshrc
```
- Linux, macOS, or WSL2 only (no native Windows)
- No prerequisites — installs Python 3.11 and uv automatically
- **Minimum 64,000 token context window required** — verified at startup

### 2. Model Provider (pick one)
```bash
hermes setup --portal      # Nous Portal — recommended, one OAuth, all tools included
```
Or set API key manually for OpenRouter / OpenAI / local Ollama endpoint.
Note : this has already been setup as gemini 3.5

### 3. MCP Support (for future calendar/event integration)
```bash
cd ~/.hermes/hermes-agent
uv pip install -e ".[mcp]"
```

### 4. Verify Setup
```bash
hermes doctor        # checks Node, Python, model connection, tools
hermes --tui         # launch and confirm banner shows model + tools
```

---

## Fitness Phase × Timeline × Split Rules

This is the core intelligence of the coach. Hermes must internalize these rules during onboarding and apply them when recommending a plan.

### Phase Definitions

| Phase | Goal | Caloric State |
|---|---|---|
| Aggressive Mini Cut | Rapid fat loss, muscle preservation | Large deficit |
| Moderate Cut | Sustainable fat loss | Moderate deficit |
| Recomposition | Lose fat, gain muscle simultaneously | Maintenance or slight deficit |
| Maintenance | Hold current physique, build habits | Maintenance calories |
| Lean Bulk | Muscle gain, minimal fat | Slight surplus |
| Long Bulk | Maximum muscle gain | Moderate surplus |

### Phase × Timeline Fit

| Phase | Minimum | Maximum | Sweet Spot |
|---|---|---|---|
| Aggressive Mini Cut | 21 days | 6 weeks | 21–30 days |
| Moderate Cut | 2 months | 3 months | 2–3 months |
| Recomposition | 2 months | 3 months | 3 months |
| Maintenance | 21 days | 3 months | 2 months |
| Lean Bulk | 3 months | 6 months | 3 months |
| Long Bulk | 3 months | 6 months | 6 months |

> **Hard minimum across all phases: 21 days.** This is the minimum period to establish a new habit. Hermes must reject any timeline shorter than this.
> **Hard maximum: 6 months.** The longest tracking period the coach will set goals for.

### Split Decision Rules

The coach supports exactly three splits. No others.

| Split | Days/Week | Best For |
|---|---|---|
| Full Body | 3 | Any phase ≤ 3 available days, or aggressive mini cut |
| Upper-Lower | 4–5 | Moderate cut, recomp, maintenance, long bulk |
| Push-Pull-Legs (PPL) | 6 | Short bulks only (21 days – 2 months) |

**Decision logic Hermes must follow:**

```
IF days_available ≤ 3
  → Full Body (always, regardless of phase)

IF days_available = 4 or 5
  → Upper-Lower (always)

IF days_available = 6
  IF phase = bulk AND timeline ≤ 2 months → PPL
  IF phase = bulk AND timeline > 2 months → Upper-Lower
    (note to user: PPL not recommended beyond 2 months due to cumulative fatigue)
  IF phase = cut OR recomp OR maintenance → Upper-Lower
    (6-day cuts risk muscle loss from insufficient recovery)
```

---

## Timeline Hierarchy & Nested Milestones

Every plan is anchored to a master timeline (up to 6 months) and broken into nested periods. Shorter user-chosen timelines are treated as nested milestones within the larger arc.

```
6-Month Vision (master anchor)
  └── Quarterly Checkpoint (3 months)
        └── 2-Month / 90-Day Block
              └── Monthly Review
                    └── 21-Day Habit Cycle (minimum executable unit)
                          └── Weekly Plan
                                └── Daily Session
```

If a user chooses a shorter timeline (e.g. 90 days), Hermes:
1. Anchors it against the 6-month maximum context
2. Sets quarterly or monthly checkpoints within the chosen period
3. Structures 21-day habit blocks as the base unit
4. Designs weekly plans within each habit block

---

## Skill Architecture

These are the skills Hermes writes, updates, and compounds over time:

| Skill | Created When | Contains | Updated When |
|---|---|---|---|
| `user_fitness_profile` | After onboarding | Goals, phase, level, equipment, injuries, preferences | User reports life change or injury |
| `master_timeline_skill` | After timeline selection | Full arc, nested milestones, phase sequence | At each milestone boundary |
| `period_goal_skill` | At each period start | Measurables, targets, split for this block | At period review |
| `habit_block_skill` | Every 21 days | Current habit focus, compliance rate, adjustments | Daily evaluation |
| `weekly_workout_plan` | Every Sunday | 7-day session breakdown with exercises, sets, reps | After each daily check-in |
| `daily_session_evaluator` | After first check-in | Scoring weights tuned to this user's self-reporting | As patterns emerge |
| `difficulty_adjuster` | After first adjustment | How aggressively to scale for this user | Each habit block boundary |
| `external_event_handler` | First time user sends event | How to compress/shift plan around constraints | Each new event type |

---

## Project Architecture (TUI Phase)

```
hermes --tui
      │
      ├── Onboarding Flow
      │     ├── Collect: goal, phase, level, equipment, days, injuries
      │     ├── Recommend: timeline + split (with reasoning)
      │     ├── Confirm or let user override
      │     └── Write: user_fitness_profile + master_timeline_skill
      │
      ├── Plan Generation
      │     ├── Build nested milestone structure
      │     ├── Generate first 21-day habit block
      │     ├── Generate first week's sessions
      │     └── Write: period_goal_skill + habit_block_skill + weekly_workout_plan
      │
      ├── Daily Check-in (user-initiated in TUI, cron in future Telegram sprint)
      │     ├── Display today's session
      │     ├── Collect: completion, difficulty, energy, pain
      │     └── Trigger evaluation agent
      │
      ├── Evaluation Agent
      │     ├── Score today's session
      │     ├── Determine adjustment (increase / maintain / decrease / rest)
      │     ├── Rewrite tomorrow in weekly_workout_plan
      │     └── Update daily_session_evaluator skill with new pattern data
      │
      └── External Context Handler
            ├── Parse: trip / injury / event from user message
            ├── Recalibrate master_timeline_skill
            ├── Rewrite affected weeks
            └── Confirm changes to user
```

---

## Sprint 1 — Core Loop (4 hours)

### Hour 1: Install + Onboarding Flow
- Install Hermes, verify with `hermes doctor`, launch TUI
- Build onboarding prompt (one question at a time, conversational):
  - Primary goal
  - Fitness phase (explain each briefly if user unsure)
  - Current level (beginner / intermediate / advanced)
  - Available equipment
  - Days per week available
  - Preferred session duration
  - Any injuries or restrictions
  - Chosen timeline (Hermes validates against 21-day min / 6-month max)
- Hermes recommends split based on phase × timeline × days rules
- User confirms or overrides (Hermes notes override in profile)
- Writes `user_fitness_profile` skill

### Hour 2: Timeline + Plan Generation
- Hermes builds nested milestone structure from timeline
- Generates first 21-day habit block with:
  - Weekly focus themes
  - Daily session types (Push / Pull / Legs or Upper / Lower or Full Body)
  - Specific exercises, sets, reps, rest periods
- Writes `master_timeline_skill`, `period_goal_skill`, `habit_block_skill`, `weekly_workout_plan`
- Displays full Week 1 plan in TUI for user review

### Hour 3: Daily Check-in Flow
- User types `/checkin` in TUI (or custom slash command)
- Hermes displays today's planned session
- After workout, user responds to:
  - Completed? (Yes / Partial / No)
  - Difficulty (Too easy / Right / Too hard)
  - Energy level (1–5)
  - Any pain or discomfort?
- Hermes scores session and shows brief evaluation summary

### Hour 4: Evaluation + Adjustment
- Evaluation agent processes check-in data
- Applies adjustment logic:
  - "Too easy" 2+ days → increase volume or intensity
  - "Too hard" or incomplete → reduce load or insert rest day
  - Pain reported → flag exercise, suggest alternative
- Rewrites tomorrow's session in `weekly_workout_plan`
- Confirms: *"Tomorrow adjusted. Here's what changed and why."*

**Sprint 1 Exit Criteria:** Full loop working in TUI — onboard → plan → check-in → evaluate → adjust.

---

## Sprint 2 — Intelligence Layer (4 hours)

### Hour 5: Smarter Evaluation + Weekly Review
- Improve scoring to weight multiple signals together (not just difficulty)
- Add 21-day habit block review:
  - Compliance rate
  - Trend direction
  - Whether to progress phase or extend current block
- Add weekly Sunday summary:
  - Sessions completed vs planned
  - Key wins and gaps
  - Preview of next week

### Hour 6: External Context Handler
- User can message mid-plan:
  - *"Work trip June 5–8, no gym access"*
  - *"Hurt my shoulder yesterday"*
  - *"I have a 10K race in 3 weeks"*
- Hermes parses event, determines impact window, recalibrates plan
- Writes `external_event_handler` skill — future events of the same type handled faster
- Confirms all changes explicitly before writing

### Hour 7: Phase Transition Logic
- At end of a phase period, Hermes evaluates whether to:
  - Transition to next phase (e.g. cut → maintenance → bulk)
  - Extend current phase if compliance was low
  - Adjust measurables if user's rate of progress differs from projection
- Proposes transition with reasoning, user confirms
- Updates `master_timeline_skill` and `period_goal_skill`

### Hour 8: Polish + Demo Prep
- Clean all prompts for consistent coach tone (direct, encouraging, not robotic)
- Create custom slash commands for common actions:
  - `/checkin` — today's check-in
  - `/plan` — show current week
  - `/timeline` — show full milestone arc
  - `/adjust` — manually flag a change
- Run full end-to-end test: onboard → 3 simulated check-ins → adjustment → external event
- Document 3 moments where the skill loop visibly improved Hermes's behavior (for write-up)

**Sprint 2 Exit Criteria:** Adaptive coach with phase awareness, milestone reviews, external context handling, and polished TUI experience.

---

## Future Sprint — Telegram Migration

When ready, the migration is a delivery swap only. Logic stays identical.

**Steps:**
1. Create Telegram bot via `@BotFather` → copy token
2. `hermes config set channels.telegram.botToken "YOUR_TOKEN"`
3. `hermes gateway start`
4. Use `/sethome` in Telegram chat to set delivery channel
5. Replace manual `/checkin` with evening cron: `every day at 8:00 PM → run check-in flow`
6. Add morning cron: `every day at 7:00 AM → send today's workout`

No prompt changes. No skill changes. No logic changes.

---

## Key Prompt Templates

### Onboarding System Prompt
```
You are a knowledgeable, direct personal fitness coach onboarding a new client.
Ask the following one at a time in a warm, conversational tone:
1. Primary fitness goal (fat loss / muscle gain / recomposition / maintenance / athletic performance)
2. Desired fitness phase — explain: aggressive cut, moderate cut, recomp, maintenance, lean bulk, long bulk
3. Current fitness level (beginner / intermediate / advanced)
4. Available equipment (none / resistance bands / home gym / full commercial gym)
5. Days per week available to train
6. Preferred session duration in minutes
7. Any injuries, limitations, or medical conditions
8. Desired timeline (remind them: 21-day minimum, 6-month maximum)

After all answers:
- Recommend a split based on the phase × timeline × days rules
- If the user's chosen timeline doesn't fit their phase well, flag it and suggest a better fit with reasoning
- Allow the user to override your recommendation — note any override in their profile
- Summarize their full profile and confirm before writing the skill

Write skill: user_fitness_profile (Output strictly as a JSON object, ensuring it matches the system's expected properties for goals, phase, and limitations)
```

### Phase × Split Recommendation Prompt
```
Given the user's fitness profile:
- Phase: {phase}
- Timeline: {timeline}
- Days available: {days}
- Equipment: {equipment}

Apply the following rules strictly:
- days ≤ 3 → Full Body
- days = 4 or 5 → Upper-Lower
- days = 6 AND phase = bulk AND timeline ≤ 2 months → PPL
- days = 6 AND phase = bulk AND timeline > 2 months → Upper-Lower (explain cumulative fatigue risk)
- days = 6 AND phase = cut/recomp/maintenance → Upper-Lower (explain recovery importance)

Output:
1. Recommended split with clear reasoning
2. Why this fits their phase and timeline specifically
3. One trade-off they should be aware of
```

### Daily Evaluation Prompt
```
User fitness profile: {user_fitness_profile skill}
Today's planned session: {session from weekly_workout_plan}
Check-in response: {check_in_data}

Evaluate:
1. Session score (1–10) with brief reasoning
2. Adjustment for tomorrow: increase / maintain / decrease / rest — be specific (e.g. "reduce working sets from 4 to 3", not just "decrease")
3. Flag any pain reports and suggest exercise substitution
4. One-line motivational message (match the user's tone — they hate fluff, keep it real)

Update weekly_workout_plan skill with tomorrow's adjusted session.
Update daily_session_evaluator skill with any new pattern observed.
```

### External Event Prompt
```
User has shared an external constraint: "{user_message}"

Current plan: {master_timeline_skill}

Steps:
1. Identify the impact window (which days/weeks are affected)
2. Determine options: compress, shift, substitute, or skip
3. Propose the least disruptive recalibration that preserves overall progress
4. Present the changes clearly — what moves, what stays, what is lost
5. Wait for user confirmation before writing any skill updates

On confirmation:
- Update master_timeline_skill
- Update affected weeks in weekly_workout_plan
- Write or update external_event_handler skill with this event type and resolution
```

---

## Measurables by Phase

Hermes should track and report on these per phase:

| Phase | Primary Measurable | Secondary Measurable |
|---|---|---|
| Aggressive Mini Cut | Weight (weekly) | Waist circumference |
| Moderate Cut | Weight (bi-weekly) | Body fat % estimate, strength retention |
| Recomposition | Measurements (monthly) | Strength progress, photos |
| Maintenance | Strength consistency | Compliance rate |
| Lean Bulk | Strength gains (weekly) | Weight gain rate (target: 0.25–0.5kg/week) |
| Long Bulk | Strength gains (bi-weekly) | Weight gain rate, monthly photos |

---

## Risk Log

| Risk | Mitigation |
|---|---|
| User picks timeline that doesn't fit phase | Hermes flags mismatch with reasoning, suggests better fit, allows override |
| PPL fatigue not obvious to user | Hermes proactively warns if bulk timeline approaches 2-month mark |
| Skill overwrites during testing | Version skill names during dev (e.g. `weekly_workout_plan_v2`) |
| 21-day minimum feels restrictive | Frame it positively — "21 days is one full habit cycle, the minimum for real results" |
| TUI session not persisting between days | Use `hermes --tui -c` to resume; skills persist in `~/.hermes` regardless |
| Node.js not installed for TUI | Run `hermes doctor` first; install Node ≥ 20 if flagged |