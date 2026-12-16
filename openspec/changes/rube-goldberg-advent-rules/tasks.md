# Tasks

## 1. Project scaffolding

- [x] 1.1 Scaffold a Vite + React + TypeScript app and verify `npm run dev` serves a blank page
- [x] 1.2 Add Vitest and a sample test, and verify `npm test` passes
- [x] 1.3 Add a README with run and test commands, and verify the commands work as written

## 2. Rule engine core (pure TypeScript, no UI)

- [ ] 2.1 Define the types for events (with a path), calendars, doors, inventory, rules, world state and trace, with the calendar as a recursive tree (only the top level used at first), and verify `tsc --noEmit` passes
- [ ] 2.2 Implement rule evaluation with conditions and ordered actions, and verify tests for passing and failing conditions pass
- [ ] 2.3 Implement chaining with a breadth-first queue, cycle detection keyed on (rule, source event, path) and a depth cap of 50, and verify tests for the two-step chain and the infinite loop pass
- [ ] 2.4 Produce the trace for every run, and verify a test asserts the trace contents for a three-rule chain

## 3. Convoluted calendar mechanics (engine)

- [ ] 3.1 Implement the door state machine (locked, latched, jammed, ajar, open, rusted-shut) with its transition table, and verify unit tests for every scenario under "Door states" pass
- [ ] 3.2 Implement door prerequisites (all-of and ordered), and verify tests for the unmet and out-of-order scenarios pass
- [ ] 3.3 Implement the inventory (keys, coins, advent points), door costs and items inside doors, and verify tests for the cost shortfall and key pickup scenarios pass
- [ ] 3.4 Emit events for state changes, key found and token spent, and verify a rule triggered by "key found" fires in a test
- [ ] 3.5 Implement the seeded board generator (shuffled layout, riddle labels whose answers equal the door number), and verify tests that the same seed gives the same board, that every riddle resolves to its door number, and that the default setup is solvable
- [ ] 3.6 Implement the simulated date and the reveal-number hint token, and verify the demo-mode scenario in a test

## 4. Absurd catalogue and mocked world

- [ ] 4.1 Implement the descriptor registry and the conditions (moon phase, city weather, weekday parity, door N in state S, odd or prime open count, holding a key, inventory at least N), and verify unit tests cover each
- [ ] 4.2 Implement the simulated world (computed moon phase, seeded weather, manual overrides), and verify the same inputs always give the same output
- [ ] 4.3 Implement the actions (open door, fill door, unjam, latch, rust shut, grant item, spend tokens, haiku, webhook, email, fanfare), and verify unit tests cover each
- [ ] 4.4 Implement the mocked outbox, with real webhook delivery disabled by default, and verify a test shows no network call is made when it is off
- [ ] 4.5 Implement the template-based haiku generator, and verify the Lisbon example mentions the city or its weather

- [ ] 4.6 Implement the browser sensor adapter with overrides and the six sensor conditions (battery, online, tab visibility, local hour, colour scheme, screen size), and verify tests with injected values and the "unknown" fallback pass

## 5. Calendar UI

- [ ] 5.1 Build the scrambled board with riddle labels, door states, the knock interaction and content display, and verify by hand that each state behaves as specced
- [ ] 5.2 Add the inventory panel, the reveal-number control and the simulated-date toggle, and verify by hand that a latched door opens with a key and day 24 lifts the date restrictions
- [ ] 5.3 Persist the calendar, inventory, rules and settings to `localStorage` with a schema version, plus a reset button that re-seeds the board, and verify a reload keeps the state and reset regenerates it

## 6. Rule builder UI

- [ ] 6.1 Build the rule list with create, edit, enable or disable, duplicate and delete, and verify each operation by hand
- [ ] 6.2 Render the trigger, condition and action forms from the registry parameter schemas, and verify the Lisbon haiku example can be built without writing code
- [ ] 6.3 Validate rules on save (a trigger and at least one action are required), and verify the error messages name the missing part
- [ ] 6.4 Add the world panel (moon and weather overrides) and the outbox panel, and verify an override changes a condition result and a mock email appears in the outbox

## 7. Contraption view

- [ ] 7.1 Render the node and edge diagram from the rules and doors, with distinct "requires" edges for prerequisites, and verify the "door 7 → rule → door 19" example and a prerequisite edge appear
- [ ] 7.2 Replay a run trace as an animation with an adjustable speed and a skip toggle, and verify a three-rule chain highlights step by step
- [ ] 7.3 Add the dramatic failure state for cycle and depth halts, and verify the looping example marks the offending rule
- [ ] 7.4 Add the trace panel with a clear button, and verify it matches the latest run

## 8. Demo polish and integration check

- [ ] 8.1 Add a "load demo contraption" button with a pre-built absurd setup (keys, a jammed door, a prerequisite chain and one deliberate cycle), and verify it loads and runs end to end
- [ ] 8.2 Run the full flow by hand (read a riddle, find a key, open doors, build a rule, watch the animation, read the trace and outbox), and verify there are no console errors

## 9. Stretch (only if time allows)

- [ ] 9.1 Implement nested sub-calendars (maximum depth 3) with breadcrumb navigation and the "spawn sub-calendar" action, and verify the cross-level cycle test and the collapsible diagram group
- [ ] 9.2 Implement content rarity tiers and expiry with the "content expired" trigger, and verify an item decays on the simulated clock
- [ ] 9.3 Add the geolocation sensor (real weather and moon for the user's position) and a shake-to-knock action for jammed doors on phones, both behind a permission prompt, and verify by hand that denying the prompt leaves the sensors "unknown"
- [ ] 9.4 Add an alternative calendar display (the 25-hour "Mercatino" day or Roman numerals) and the "bureaucracy delay", and verify by hand that they change door availability as described
