# Proposal

## Why

Advent calendars are simple: one door a day, one treat behind it. This is a hackathon project that does the opposite. It is an IFTTT-style rule engine where the doors of an advent calendar are both the triggers and the actions, so users can wire them into absurd, needlessly complicated Rube-Goldberg contraptions. The goal is a fun, demoable web app. It does not have to be fully functional or production-grade.

## What Changes

- New web app (greenfield; the repo has no application code yet).
- A deliberately convoluted calendar of 24 doors: a scrambled board with riddle labels instead of numbers, six door states (locked, latched, jammed, ajar, open, rusted-shut), keys, tokens and an inventory, and door prerequisites. Nested sub-calendars, content rarity and expiry, and alternative calendars are stretch goals. Each door can be a **trigger** (fires when opened or changed) and/or an **action target** (receives content or a state change when a rule fires).
- A rule builder with the shape "WHEN <trigger> [IF <absurd condition>…] THEN <action>…", where rules can chain (an action that fills or opens a door can trigger another rule).
- A catalogue of silly conditions (moon phase, weather in a named city, day-of-week parity, "a prime-numbered door was opened first") and silly actions (generate a haiku, fill a door with content, send a webhook, send an email, play a fanfare).
- A contraption view that shows the rule chain as a diagram and animates it when it runs, including cycle and runaway detection with a deliberately dramatic failure state.
- Integrations are **mocked by default** (webhook and email outputs write to an in-app "outbox" log). Real webhook delivery is optional and off by default.
- Out of scope: user accounts and auth, real email delivery, production hosting, a mobile app, and any real third-party OAuth integrations.

## Capabilities

### New Capabilities
- `advent-calendar`: the 24-door calendar, door states (locked, openable, open, filled), door contents, and the open-a-door behaviour that serves as a trigger source.
- `contraption-rules`: defining and storing rules (trigger, conditions, actions), chaining them, and evaluating them with cycle and depth protection.
- `absurd-catalog`: the catalogue of silly conditions and actions, including mocked integrations (outbox, webhook, email) and a simulated clock and world state (moon phase, weather).
- `contraption-view`: the visual diagram of rules and doors and the animated run/trace of a firing chain.

### Modified Capabilities
<!-- None: greenfield project, no existing specs. -->

## Impact

- New code only: a frontend web app plus a small local backend or in-browser engine for rule evaluation (decided in design.md).
- No existing code, APIs, or specs are affected. `souk-setup(4).py` in the repo root is unrelated and is not touched.
- Dependencies are limited to a web framework and a diagram or animation library; there are no external services by default.
