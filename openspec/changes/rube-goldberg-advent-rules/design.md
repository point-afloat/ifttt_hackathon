# Design

## Context

Greenfield repo with no application code. This is a hackathon demo, so speed to a working demo and visual delight beat robustness. See proposal.md for motivation and the specs for behavior.

## Goals / Non-Goals

**Goals:**
- Runs entirely in the browser, with a one-command dev start and no backend or accounts.
- A pure, testable rule engine, separate from the UI.
- Deterministic demos, so the same rules and world state give the same trace.

**Non-Goals:**
- Server-side persistence, multi-user sharing, auth.
- Real third-party integrations.
- Scheduling or running rules while the page is closed.

## Decisions

- **Client-only SPA (Vite + TypeScript, React).** Persistence in `localStorage`. Alternatives: a Node backend (more setup, nothing needed for the demo) or plain JS (less safety in the engine). A backend can be added later for real webhooks.
- **Engine as a pure function module.** `run(event, state, rules, world) → { state, trace, halted? }`, with no DOM access. The UI replays the trace for animation. This makes the animation a presentation concern and tests simple.
- **Event queue, breadth-first, with a visited set.** Cycle detection keys on (rule id, source event id), plus a hard depth cap of 50.
- **Catalogue as data-driven registry.** Each condition or action is a descriptor (id, label, parameter schema, evaluate/execute function), so adding a new absurd block is one entry and the rule builder renders its form from the schema.
- **Simulated world.** Moon phase is computed from the date with a simple synodic-period formula. Weather is a seeded pseudo-random function of (city, date). Both can be overridden in a panel.
- **Diagram with SVG + a small layout lib (e.g. React Flow).** Alternative: hand-rolled SVG. A library is faster to build and gives drag and zoom for free.
- **Haiku generation from templates and word banks**, seeded by inputs. An LLM call is rejected: it needs keys and network, and it breaks determinism.

- **Door model as an explicit state machine.** States are locked, latched, jammed, ajar, open and rusted-shut. A transition table says which hand actions and which rule actions may move a door between states, with guards for keys, knocks, costs and prerequisites. Alternative: ad-hoc flags per door, which become unreadable.
- **Board as a recursive tree of calendars (built to be extended).** The state shape is `Calendar { id, doors[], children }` from day one, with only the top level used in the first version. Events carry a path. Alternative: bolting nesting on later, which would change event identity and persistence.
- **Scrambled layout and riddles from a seeded PRNG.** Riddles come from a small set of templates (arithmetic, prime, calendar facts) and the answer is always the door number. A fixed seed gives a reproducible board for demos.
- **Browser sensors behind a thin adapter.** Battery, online status, tab visibility, local hour, colour scheme and screen size are read in a browser-only adapter that fills the same world-state object as moon and weather, and manual overrides win. The engine never calls browser APIs, so tests inject values. Unavailable sensors (for example Battery on Firefox) are reported as unknown. Alternative: read APIs inside conditions, which breaks determinism and testing.
- **Inventory is part of the engine state, not UI state**, so rules can read and change it.

## First-version scope

In the first version: scrambled board and riddle labels, the six door states, keys, tokens and inventory, door dependencies, and the new triggers, conditions and actions. Stretch, done only if time allows: nested sub-calendars, content rarity and expiry, alternative calendars and the "bureaucracy delay". The data model and event identity already allow for nesting.

## Risks / Trade-offs

- [Mechanics make the calendar unplayable or impossible to finish] → Add a "solvability check" for the default setup, plus a "reveal number" control and a demo mode.
- [Scope blow-up from mechanics] → Keep the first-version scope above and the stretch items last in the task list.

- [Scope creep from "more absurd blocks"] → Ship a small catalogue (about 5 conditions and 6 actions) first; extend only if time permits.
- [Animation tangled with engine logic] → The engine returns a trace; the view only replays it.
- [Runaway chains freeze the tab] → Depth cap plus cycle detection, and the engine is synchronous but bounded.
- [`localStorage` schema changes break saved data] → Version the stored object and reset on mismatch.

## Open Questions

- Whether to include a "share contraption as JSON" export, if time permits.
